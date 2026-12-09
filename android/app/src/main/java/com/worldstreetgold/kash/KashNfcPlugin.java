package com.worldstreetgold.kash;

import android.content.Intent;
import android.net.Uri;
import android.nfc.NdefMessage;
import android.nfc.NdefRecord;
import android.nfc.NfcAdapter;
import android.nfc.Tag;
import android.nfc.tech.Ndef;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// The WebView has no Web NFC, so the app reads the card's one URL record here and hands only that URL to the page.
// While the app is in front it always holds NFC, so Android never opens a tapped card's link in the browser,
// which would also spend the tap the page is about to send.
@CapacitorPlugin(name = "KashNfc")
public class KashNfcPlugin extends Plugin {

    private static final int FLAGS =
        NfcAdapter.FLAG_READER_NFC_A | NfcAdapter.FLAG_READER_NFC_B | NfcAdapter.FLAG_READER_NFC_F | NfcAdapter.FLAG_READER_NFC_V;

    private PluginCall pending;

    @Override
    public void load() {
        startReader();
    }

    @PluginMethod
    public void read(PluginCall call) {
        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());
        if (adapter == null) {
            call.reject("This phone has no NFC.", "UNSUPPORTED");
            return;
        }
        if (!adapter.isEnabled()) {
            call.reject("NFC is switched off.", "NFC_OFF");
            return;
        }
        finish(null, "Another read started.", "STOPPED");
        pending = call;
        startReader();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        finish(null, "Stopped reading.", "STOPPED");
        call.resolve();
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_NFC_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    // reader mode only runs while the app is in front, so it pauses and resumes with the activity
    @Override
    protected void handleOnPause() {
        stopReader();
    }

    @Override
    protected void handleOnResume() {
        startReader();
    }

    private void startReader() {
        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());
        if (adapter == null || getActivity() == null) return;
        getActivity().runOnUiThread(() -> adapter.enableReaderMode(getActivity(), this::onTag, FLAGS, null));
    }

    private void stopReader() {
        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());
        if (adapter == null || getActivity() == null) return;
        getActivity().runOnUiThread(() -> adapter.disableReaderMode(getActivity()));
    }

    // a tap with no read waiting is held and dropped, so it never leaves the app
    private void onTag(Tag tag) {
        if (pending == null) return;
        Ndef ndef = Ndef.get(tag);
        NdefMessage message = ndef == null ? null : ndef.getCachedNdefMessage();
        String url = message == null ? null : firstUrl(message);
        if (url == null) {
            finish(null, "That isn't a Kash Card.", "NOT_KASH");
            return;
        }
        JSObject result = new JSObject();
        result.put("url", url);
        finish(result, null, null);
    }

    private static String firstUrl(NdefMessage message) {
        for (NdefRecord record : message.getRecords()) {
            Uri uri = record.toUri();
            if (uri != null) return uri.toString();
        }
        return null;
    }

    private synchronized void finish(JSObject result, String error, String code) {
        PluginCall call = pending;
        pending = null;
        if (call == null) return;
        if (result != null) call.resolve(result);
        else call.reject(error, code);
    }
}
