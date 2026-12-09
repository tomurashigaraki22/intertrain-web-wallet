import { afterEach, describe, expect, it, vi } from "vitest";
import { TapRefused, parseTap, readTap } from "./card-tap";

describe("parseTap", () => {
  it("reads generation, p and c from the card URL", () => {
    expect(
      parseTap(
        "https://live.freedomnetwork.xyz/c/1?p=EF963FF7828658A599F3041510671E88&c=0123456789abcdef"
      )
    ).toEqual({ generation: 1, p: "EF963FF7828658A599F3041510671E88", c: "0123456789abcdef" });
  });
  it("refuses anything else", () => {
    expect(parseTap("https://example.com/c/1?p=zz&c=1")).toBeNull();
  });
});

describe("readTap when the phone says no", () => {
  afterEach(() => vi.unstubAllGlobals());

  function refuse(name: string, permission?: PermissionState) {
    vi.stubGlobal(
      "NDEFReader",
      class {
        scan() {
          return Promise.reject(new DOMException("NFC permission request denied.", name));
        }
        addEventListener() {}
      }
    );
    if (permission) {
      vi.stubGlobal("navigator", {
        permissions: { query: () => Promise.resolve({ state: permission }) },
      });
    }
    return readTap(new AbortController().signal);
  }

  it("asks to turn NFC on only when the phone setting is off", async () => {
    await expect(refuse("NotReadableError", "granted")).rejects.toMatchObject({
      reason: "nfc_off",
    });
  });

  it("says Chrome is blocking Kash when the site permission is denied", async () => {
    await expect(refuse("NotAllowedError", "denied")).rejects.toMatchObject({
      reason: "blocked",
    });
  });

  it("does not blame NFC or permissions when both are allowed", async () => {
    const error = await refuse("NotAllowedError", "granted").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TapRefused);
    expect(error).toMatchObject({
      reason: "refused",
      detail: "NotAllowedError: NFC permission request denied.",
    });
  });

  it("says when the phone has no NFC", async () => {
    await expect(refuse("NotSupportedError")).rejects.toMatchObject({
      reason: "unsupported",
      message: "This phone can't read cards. Use an Android phone with NFC.",
    });
  });

  it("passes anything else through", async () => {
    await expect(refuse("AbortError")).rejects.not.toBeInstanceOf(TapRefused);
  });
});
