import { beforeEach, describe, expect, it, vi } from "vitest";

const plugin = vi.hoisted(() => ({
  read: vi.fn(),
  stop: vi.fn(() => Promise.resolve()),
  openSettings: vi.fn(() => Promise.resolve()),
}));

vi.mock("@capacitor/core", () => ({
  Capacitor: {
    isNativePlatform: () => true,
    isPluginAvailable: (name: string) => name === "KashNfc",
  },
  registerPlugin: () => plugin,
}));

const { TapRefused, canReadTaps, openNfcSettings, readTap } = await import("./card-tap");

const nativeError = (code: string, message = "native says no") =>
  Object.assign(new Error(message), { code });

describe("readTap in the Android app", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reads through the native plugin, since the app's WebView has no Web NFC", async () => {
    expect(canReadTaps()).toBe(true);
    plugin.read.mockResolvedValue({
      url: "https://live.freedomnetwork.xyz/c/1?p=EF963FF7828658A599F3041510671E88&c=0123456789abcdef",
    });
    await expect(readTap(new AbortController().signal)).resolves.toEqual({
      generation: 1,
      p: "EF963FF7828658A599F3041510671E88",
      c: "0123456789abcdef",
    });
  });

  it("asks to turn NFC on when the phone's NFC is off", async () => {
    plugin.read.mockRejectedValue(nativeError("NFC_OFF"));
    const error = await readTap(new AbortController().signal).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TapRefused);
    expect(error).toMatchObject({ reason: "nfc_off", detail: "NFC_OFF: native says no" });
  });

  it("says when the phone has no NFC", async () => {
    plugin.read.mockRejectedValue(nativeError("UNSUPPORTED"));
    await expect(readTap(new AbortController().signal)).rejects.toMatchObject({
      reason: "unsupported",
    });
  });

  it("refuses a tag that isn't a Kash Card", async () => {
    plugin.read.mockResolvedValue({ url: "https://example.com/" });
    await expect(readTap(new AbortController().signal)).rejects.toThrow("That isn't a Kash Card.");
  });

  it("stops the native reader when the sheet closes", async () => {
    plugin.read.mockReturnValue(new Promise(() => {}));
    const abort = new AbortController();
    const reading = readTap(abort.signal);
    abort.abort();
    await expect(reading).rejects.toThrow("Stopped reading.");
    expect(plugin.stop).toHaveBeenCalledOnce();
  });

  it("keeps the native reader holding the card after a read until the sheet closes", async () => {
    plugin.read.mockResolvedValue({
      url: "https://live.freedomnetwork.xyz/c/1?p=EF963FF7828658A599F3041510671E88&c=0123456789abcdef",
    });
    const abort = new AbortController();
    await readTap(abort.signal);
    expect(plugin.stop).not.toHaveBeenCalled();
    abort.abort();
    expect(plugin.stop).toHaveBeenCalledOnce();
  });

  it("opens Android's NFC settings natively, since WebView ignores intent links", () => {
    expect(openNfcSettings()).toBe(true);
    expect(plugin.openSettings).toHaveBeenCalledOnce();
  });
});
