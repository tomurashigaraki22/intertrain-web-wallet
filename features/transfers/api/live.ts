import { z } from "zod";
import { apiCall } from "@/api/http";
import {
  accountLookupSchema,
  bankSchema,
  recipientSchema,
  type AccountLookup,
  type Bank,
  type Recipient,
  type ResolvedAccount,
} from "./schema";

const banksSchema = z.object({
  banks: z.array(z.object({ code: z.string().min(1), name: z.string().min(1) })),
});
const savedSchema = z.object({
  recipients: z.array(
    z.object({ id: z.string(), account: z.string(), fields: z.record(z.string(), z.string()) })
  ),
});

export async function getBanks(): Promise<Bank[]> {
  const { banks } = banksSchema.parse(await apiCall("/kash/banks"));
  return banks.map((bank) => bankSchema.parse({ id: bank.code, name: bank.name }));
}

export async function getRecipients(): Promise<Recipient[]> {
  const { recipients } = savedSchema.parse(await apiCall("/kash/recipients?kind=bank"));
  return recipients.map((saved) =>
    recipientSchema.parse({
      id: saved.id,
      name: saved.fields.accountName ?? "",
      accountNumber: saved.account,
      bankId: saved.fields.bankCode ?? "",
    })
  );
}

export async function resolveAccount(input: AccountLookup): Promise<ResolvedAccount> {
  const { accountNumber, bankId } = accountLookupSchema.parse(input);
  const found = z.object({ accountName: z.string().min(1) }).parse(
    await apiCall("/kash/banks/resolve", {
      method: "POST",
      body: { bankCode: bankId, accountNumber },
    })
  );
  return { name: found.accountName };
}

export async function saveRecipient(input: Omit<Recipient, "id">): Promise<Recipient[]> {
  await apiCall("/kash/recipients", {
    method: "POST",
    body: {
      kind: "bank",
      account: input.accountNumber,
      fields: { accountName: input.name, bankCode: input.bankId },
    },
  });
  return getRecipients();
}
