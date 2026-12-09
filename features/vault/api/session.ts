import { z } from "zod";
import type { ChainKey } from "@/api/chain";
import { apiCall } from "@/api/http";
import { hex } from "@/lib/hex";

const challengeSchema = z.object({ message: z.string().min(1) });
const signedInSchema = z.object({ token: z.string().min(1), expiresAt: z.iso.datetime() });
const meSchema = z.object({
  spendAddress: z.string().nullable(),
  profile: z.object({ firstName: z.string() }).nullable(),
});

type Keys = { kash: ChainKey; spend: ChainKey };
type Local = { firstName: string; avatarSeed: string };

let current: { token: string; expiresAt: number; settled: boolean } | null = null;

const sign = (key: ChainKey, text: string) => hex(key.sign(new TextEncoder().encode(text)));

// the server's Spend link message: only the Spend key can tie Spend to this wallet
const spendLinkMessage = (kash: string, spend: string, timestamp: number) =>
  `kash-spend-link/v1\n${kash}\n${spend}\n${timestamp}`;

async function signIn({ kash }: Keys) {
  const { message } = challengeSchema.parse(
    await apiCall("/kash/auth/challenge", {
      method: "POST",
      body: { address: kash.address },
      auth: false,
    })
  );
  const signed = signedInSchema.parse(
    await apiCall("/kash/auth/verify", {
      method: "POST",
      auth: false,
      body: {
        address: kash.address,
        publicKey: hex(kash.publicKey),
        signature: sign(kash, message),
        message,
      },
    })
  );
  return { token: signed.token, expiresAt: Date.parse(signed.expiresAt), settled: false };
}

// first sign-in on this phone: link Spend and save the name if the server lacks them
// (linking Spend first leaves a profile row with an empty name)
async function settle(keys: Keys, local: Local) {
  const me = meSchema.parse(await apiCall("/kash/me"));
  if (!me.spendAddress) {
    const timestamp = Date.now();
    await apiCall("/kash/me/spend-link", {
      method: "POST",
      body: {
        spendAddress: keys.spend.address,
        spendPublicKey: hex(keys.spend.publicKey),
        timestamp,
        signature: sign(
          keys.spend,
          spendLinkMessage(keys.kash.address, keys.spend.address, timestamp)
        ),
      },
    });
  }
  if (!me.profile?.firstName) {
    await apiCall("/kash/me", {
      method: "PUT",
      body: { firstName: local.firstName, lastName: "", avatarSeed: local.avatarSeed },
    });
  }
}

export async function sessionToken(keys: Keys, local: Local, fresh: boolean) {
  if (fresh || !current || current.expiresAt < Date.now() + 60_000) current = await signIn(keys);
  if (!current.settled) {
    current.settled = true;
    try {
      await settle(keys, local);
    } catch (error) {
      current.settled = false;
      throw error;
    }
  }
  return current.token;
}

export function endSession() {
  current = null;
}
