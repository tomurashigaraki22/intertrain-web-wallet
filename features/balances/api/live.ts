import { z } from "zod";
import { apiCall } from "@/api/http";
import { kashToMinor, minorToKash } from "@/lib/money";
import { pocketAddress, sendFromPocket } from "@/api/signer";
import { moveInSend } from "../lib/move-cost";
import { balancesSchema, moveSchema, type Balances, type MoveInput } from "./schema";

const digits = z.string().regex(/^\d+$/).transform(BigInt);
const balancesResponse = z.object({
  kashMicro: digits,
  spendMicro: digits,
  spendKobo: digits.optional(),
  moveTo: z.string().optional(),
  spendToKash: z.boolean().optional(),
  rates: z.object({ ngnPerUsd: digits, spendNgnPerUsd: digits.nullable().optional() }),
  updatedAt: z.iso.datetime(),
});

// Spend is naira on the server's ledger; it is held here in Kash units at the live rate so every screen reads it one way
// only naira has a live rate; other display currencies come with a later rates feed
export async function getBalances(): Promise<Balances> {
  const raw = balancesResponse.parse(await apiCall("/kash/balances"));
  return balancesSchema.parse({
    kash: raw.kashMicro,
    spendable:
      raw.spendKobo === undefined
        ? raw.spendMicro
        : minorToKash(raw.spendKobo, raw.rates.ngnPerUsd),
    rates: { USD: 100n, NGN: raw.rates.ngnPerUsd },
    ...(raw.spendKobo !== undefined && raw.rates.spendNgnPerUsd
      ? { moveInRate: raw.rates.spendNgnPerUsd }
      : {}),
    updatedAt: raw.updatedAt,
  });
}

const MOVE_IN_MEMO = "kash:spend";
const POLL_MS = 3000;

// Spend lives on the server's ledger: Kash in is a send to the server, Spend out is paid by the server
export async function moveBalance(input: MoveInput): Promise<Balances> {
  const { from, amount } = moveSchema.parse(input);
  const raw = balancesResponse.parse(await apiCall("/kash/balances"));
  if (raw.spendKobo === undefined || !raw.moveTo) {
    const target = pocketAddress(from === "kash" ? "spend" : "kash");
    await sendFromPocket(from === "kash" ? "kash" : "spend", target, amount, "kash:move");
    return getBalances();
  }
  if (from === "kash" || from === "oldSpend") {
    const spendRate = raw.rates.spendNgnPerUsd;
    if (!spendRate)
      throw new Error("We couldn't get the naira rate right now. Try again in a minute.");
    const send = moveInSend(amount, raw.rates.ngnPerUsd, spendRate);
    const txHash = await sendFromPocket(
      from === "kash" ? "kash" : "spend",
      raw.moveTo,
      send,
      MOVE_IN_MEMO
    );
    await moveIn(txHash);
  } else {
    const result = moveResult.parse(
      await apiCall("/kash/spend/out", {
        method: "POST",
        body: {
          amountKobo: kashToMinor(amount, raw.rates.ngnPerUsd).toString(),
          requestId: crypto.randomUUID(),
        },
      })
    );
    if (result.state === "failed")
      throw new Error("We couldn't move that to Kash. Your Spend wasn't charged.");
  }
  return getBalances();
}

const moveResult = z.object({ state: z.enum(["done", "failed", "review"]) });

// the chain can take a few seconds to confirm the send
async function moveIn(txHash: string) {
  for (let tries = 0; ; tries++) {
    try {
      return moveResult.parse(
        await apiCall("/kash/spend/in", { method: "POST", body: { txHash } })
      );
    } catch (error) {
      if (tries >= 10 || !(error instanceof Error) || !/still confirming/i.test(error.message))
        throw error;
      await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    }
  }
}
