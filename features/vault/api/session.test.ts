import * as ed from "@noble/ed25519";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_KASH_API = "https://api.test/v1";
});

const { apiCall } = await import("@/api/http");
const { pocketAddress } = await import("@/api/signer");
const { forgetWallet, lock, restoreWallet, unlockWithPin } = await import("./live");

const PHRASE =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const KASH = "wsk1q9z39gvyylmsn2jq373qxr534rw6jwd7yylw4096";
const pin = "4829";
const unhex = (s: string) => Uint8Array.from(s.match(/../g) ?? [], (b) => parseInt(b, 16));

let calls: { path: string; method: string; body: Record<string, string>; auth: string | null }[];
let server: { spendAddress: string | null; profile: { firstName: string } | null; tokens: number };

function json(status: number, body: unknown) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }));
}

function fakeBackend(input: RequestInfo | URL, init?: RequestInit) {
  const url = new URL(String(input));
  const path = url.pathname.replace("/v1", "");
  const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, string>) : {};
  const auth = new Headers(init?.headers).get("authorization");
  calls.push({ path, method: init?.method ?? "GET", body, auth });
  if (path.startsWith("/kash/names/by-address"))
    return json(200, { name: "adaobi", address: KASH });
  if (path === "/kash/auth/challenge")
    return json(200, { success: true, data: { message: `Sign in to Kash\n${body.address}` } });
  if (path === "/kash/auth/verify") {
    server.tokens += 1;
    return json(200, {
      success: true,
      data: {
        token: `t${server.tokens}`,
        expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      },
    });
  }
  if (auth !== `Bearer t${server.tokens}`)
    return json(401, {
      success: false,
      error: { code: "KASH_UNAUTHORIZED", message: "Sign in again." },
    });
  if (path === "/kash/me" && init?.method === "PUT") {
    server.profile = { firstName: body.firstName ?? "" };
    return json(200, { success: true, data: {} });
  }
  if (path === "/kash/me")
    return json(200, {
      success: true,
      data: { spendAddress: server.spendAddress, profile: server.profile },
    });
  if (path === "/kash/me/spend-link") {
    server.spendAddress = body.spendAddress ?? null;
    // the real upsert creates a profile row with an empty name
    server.profile ??= { firstName: "" };
    return json(200, { success: true, data: {} });
  }
  return json(200, { success: true, data: { ok: true } });
}

describe("signing in to the Kash backend", () => {
  beforeEach(async () => {
    calls = [];
    server = { spendAddress: null, profile: null, tokens: 0 };
    vi.stubGlobal("fetch", vi.fn(fakeBackend));
    await forgetWallet();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("signs the challenge with the Kash key, then links Spend with the Spend key and saves the name", async () => {
    await restoreWallet({
      phrase: PHRASE,
      firstName: "Ada",
      username: "adaobi",
      pin,
      hasPasskey: false,
    });
    expect(await apiCall("/kash/anything")).toEqual({ ok: true });

    const verify = calls.find((c) => c.path === "/kash/auth/verify");
    expect(verify?.body.address).toBe(KASH);
    const challenge = new TextEncoder().encode(verify?.body.message ?? "");
    expect(
      ed.verify(unhex(verify?.body.signature ?? ""), challenge, unhex(verify?.body.publicKey ?? ""))
    ).toBe(true);

    const link = calls.find((c) => c.path === "/kash/me/spend-link");
    const spend = pocketAddress("spend");
    expect(link?.body.spendAddress).toBe(spend);
    const message = new TextEncoder().encode(
      `kash-spend-link/v1\n${KASH}\n${spend}\n${link?.body.timestamp}`
    );
    expect(
      ed.verify(unhex(link?.body.signature ?? ""), message, unhex(link?.body.spendPublicKey ?? ""))
    ).toBe(true);
    expect(server.profile).toEqual({ firstName: "Ada" });
  });

  it("saves the name when the server holds a profile with no name", async () => {
    server.spendAddress = "wsk1linked";
    server.profile = { firstName: "" };
    await restoreWallet({
      phrase: PHRASE,
      firstName: "Ada",
      username: "adaobi",
      pin,
      hasPasskey: false,
    });
    await apiCall("/kash/anything");
    expect(server.profile).toEqual({ firstName: "Ada" });
  });

  it("signs in once, signs in again after a 401, and stops when locked", async () => {
    await restoreWallet({
      phrase: PHRASE,
      firstName: "Ada",
      username: "adaobi",
      pin,
      hasPasskey: false,
    });
    await apiCall("/kash/a");
    await apiCall("/kash/b");
    expect(calls.filter((c) => c.path === "/kash/auth/verify")).toHaveLength(1);
    server.tokens += 1;
    await apiCall("/kash/c");
    expect(calls.filter((c) => c.path === "/kash/auth/verify")).toHaveLength(2);
    await lock();
    await expect(apiCall("/kash/d")).rejects.toThrow("Unlock Kash again");
    await unlockWithPin(pin);
    expect(await apiCall("/kash/e")).toEqual({ ok: true });
  });
});
