import type { ChainKey } from "@/api/chain";
import { NAMES_API } from "@/config/env";
import { hex } from "@/lib/hex";

const UNREACHABLE = "We couldn't reach the username service. Check your connection and try again.";

async function call(path: string, init?: RequestInit) {
  let response: Response;
  try {
    response = await fetch(`${NAMES_API}${path}`, {
      ...init,
      headers: { "content-type": "application/json" },
      cache: "no-store",
    });
  } catch {
    throw new Error(UNREACHABLE);
  }
  const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  return { status: response.status, body };
}

export async function isNameFree(name: string) {
  const { status, body } = await call(`/check/${encodeURIComponent(name)}`);
  if (status !== 200 || typeof body?.available !== "boolean") throw new Error(UNREACHABLE);
  return body.available;
}

export async function nameOf(address: string) {
  const { status, body } = await call(`/by-address/${encodeURIComponent(address)}`);
  if (status === 404) return null;
  if (status !== 200 || typeof body?.name !== "string") throw new Error(UNREACHABLE);
  return body.name;
}

// the registry's own message format, so claims made in the Intertrain wallet stay valid
export async function claimName(key: ChainKey, name: string) {
  const timestamp = Date.now();
  const message = new TextEncoder().encode(
    `intertrain-username/v1\n${name}\n${key.address}\n${timestamp}`
  );
  const { status, body } = await call("/claim", {
    method: "POST",
    body: JSON.stringify({
      name,
      publicKey: hex(key.publicKey),
      timestamp,
      signature: hex(key.sign(message)),
    }),
  });
  if (status !== 200 || body?.name !== name) {
    throw new Error(
      typeof body?.error === "string"
        ? body.error
        : `We couldn't reserve @${name}. Try again, or pick another name.`
    );
  }
}
