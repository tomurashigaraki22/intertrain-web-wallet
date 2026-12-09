import { Capacitor, registerPlugin } from "@capacitor/core";

// a tap read from the card's NFC record; never logged or stored
export type CardTap = { generation: number; p: string; c: string };

type NdefRecord = { recordType: string; data?: DataView };
type NdefReader = {
  scan: (options?: { signal?: AbortSignal }) => Promise<void>;
  addEventListener: (
    type: "reading" | "readingerror",
    listener: (event: { message: { records: NdefRecord[] } }) => void,
    options?: { once?: boolean }
  ) => void;
};

// the Android app runs in a WebView without Web NFC, so it reads through its own native plugin
type KashNfcPlugin = {
  read: () => Promise<{ url: string }>;
  stop: () => Promise<void>;
  openSettings: () => Promise<void>;
};
const KashNfc = registerPlugin<KashNfcPlugin>("KashNfc");
const inApp = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("KashNfc");

export const canReadTaps = () =>
  inApp() || (typeof window !== "undefined" && "NDEFReader" in window);

export function parseTap(url: string): CardTap | null {
  const match = /\/c\/(\d+)\?p=([0-9a-fA-F]{32})&c=([0-9a-fA-F]{16})$/.exec(url);
  if (!match) return null;
  return { generation: Number(match[1]), p: match[2]!, c: match[3]! };
}

// Chrome answers NotReadableError when the phone's NFC switch is off and NotAllowedError
// for everything else it refuses, so the site permission tells blocked apart from the rest
export class TapRefused extends Error {
  constructor(
    message: string,
    readonly reason: "nfc_off" | "blocked" | "refused" | "unsupported",
    readonly detail = ""
  ) {
    super(message);
  }
}

// opens Android's NFC settings from Chrome
export const NFC_SETTINGS_URL = "intent:#Intent;action=android.settings.NFC_SETTINGS;end";

async function nfcPermission(): Promise<PermissionState | "unknown"> {
  if (!navigator.permissions) return "unknown";
  return navigator.permissions
    .query({ name: "nfc" as PermissionName })
    .then((status) => status.state)
    .catch(() => "unknown" as const);
}

async function plainRefusal(error: unknown) {
  if (!(error instanceof DOMException)) return error;
  const detail = `${error.name}: ${error.message}`;
  if (error.name === "NotReadableError") {
    return new TapRefused("NFC is switched off on this phone.", "nfc_off", detail);
  }
  if (error.name === "NotAllowedError") {
    return (await nfcPermission()) === "denied"
      ? new TapRefused("Chrome is blocking NFC for Kash.", "blocked", detail)
      : new TapRefused("The phone stopped Kash from reading the card.", "refused", detail);
  }
  if (error.name === "NotSupportedError") {
    return new TapRefused(
      "This phone can't read cards. Use an Android phone with NFC.",
      "unsupported",
      detail
    );
  }
  return error;
}

// the WebView ignores intent: links, so the app opens NFC settings natively
export function openNfcSettings() {
  if (!inApp()) return false;
  void KashNfc.openSettings();
  return true;
}

function nativeRefusal(error: unknown) {
  const code = (error as { code?: unknown }).code;
  const detail = `${String(code)}: ${error instanceof Error ? error.message : ""}`;
  if (code === "NFC_OFF")
    return new TapRefused("NFC is switched off on this phone.", "nfc_off", detail);
  if (code === "UNSUPPORTED") {
    return new TapRefused(
      "This phone can't read cards. Use an Android phone with NFC.",
      "unsupported",
      detail
    );
  }
  if (code === "STOPPED") return new Error("Stopped reading.");
  return new Error("Couldn't read the card. Tap again.");
}

async function readNativeTap(signal: AbortSignal): Promise<CardTap> {
  const stopped = new Promise<never>((_, reject) =>
    signal.addEventListener("abort", () => {
      void KashNfc.stop();
      reject(new Error("Stopped reading."));
    })
  );
  const { url } = await Promise.race([
    KashNfc.read().catch((error: unknown) => {
      throw nativeRefusal(error);
    }),
    stopped,
  ]);
  const tap = parseTap(url);
  if (!tap) throw new Error("That isn't a Kash Card.");
  return tap;
}

// waits for one tap and returns its read, which works once: native in the app, Web NFC in Chrome
export async function readTap(signal: AbortSignal): Promise<CardTap> {
  if (inApp()) return readNativeTap(signal);
  const Reader = (window as unknown as { NDEFReader: new () => NdefReader }).NDEFReader;
  const reader = new Reader();
  await reader.scan({ signal }).catch(async (error: unknown) => {
    throw await plainRefusal(error);
  });
  return new Promise((resolve, reject) => {
    signal.addEventListener("abort", () => reject(new Error("Stopped reading.")));
    reader.addEventListener(
      "readingerror",
      () => reject(new Error("Couldn't read the card. Tap again.")),
      { once: true }
    );
    reader.addEventListener(
      "reading",
      (event) => {
        const record = event.message.records.find((r) => r.recordType === "url" && r.data);
        const tap = record?.data ? parseTap(new TextDecoder().decode(record.data)) : null;
        if (tap) resolve(tap);
        else reject(new Error("That isn't a Kash Card."));
      },
      { once: true }
    );
  });
}
