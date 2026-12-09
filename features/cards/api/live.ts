import { z } from "zod";
import { apiCall } from "@/api/http";
import { sendFromPocket } from "@/api/signer";
import { baseUnits, sealPin } from "@/lib/card-pin";
import {
  cardAccountSchema,
  type CardAccount,
  type CardAction,
  type LiveCardAccount,
} from "./schema";

const pinKeySchema = z.object({ key: z.string().min(40) });

export async function getCardAccount(): Promise<CardAccount> {
  return cardAccountSchema.parse(await apiCall("/kash/card"));
}

async function serverKey() {
  return pinKeySchema.parse(await apiCall("/kash/card/pin-key")).key;
}

function sealedBody(action: CardAction, account: LiveCardAccount, key: string) {
  const id = account.cardholderId;
  switch (action.type) {
    case "link":
      return {
        type: "link",
        ...action.tap,
        sealedPin: sealPin(action.pin, `link|${id}|${action.tap.p.toUpperCase()}`, key),
      };
    case "withdraw":
      return {
        type: "withdraw",
        amount: action.amount,
        sealedPin: sealPin(
          action.pin,
          `withdraw|${id}|${baseUnits(action.amount)}|${account.address}`,
          key
        ),
      };
    default:
      return action;
  }
}

export async function runCardAction(action: CardAction, account: LiveCardAccount) {
  const key = action.type === "link" || action.type === "withdraw" ? await serverKey() : "";
  await apiCall("/kash/card/action", { method: "POST", body: sealedBody(action, account, key) });
}

// topping up is a plain Kash send to the card's own funding address
export async function topUpCard(amountMicro: bigint, account: LiveCardAccount) {
  if (!account.fundingAddress) throw new Error("Card top ups aren't open yet.");
  await sendFromPocket("kash", account.fundingAddress, amountMicro);
}
