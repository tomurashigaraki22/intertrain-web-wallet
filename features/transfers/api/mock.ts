import { mockCall } from "@/api/mock-call";
import { readDevice, writeDevice } from "@/api/mock-device";
import { MISSING_SUFFIX, accountNames, banks, savedRecipients } from "./fixtures";
import {
  accountLookupSchema,
  recipientSchema,
  type AccountLookup,
  type Bank,
  type Recipient,
  type ResolvedAccount,
} from "./schema";

const KEY = "kash.mock.recipients.v1";

function stored(): Recipient[] {
  return readDevice<Recipient[]>(KEY) ?? savedRecipients;
}

export function getBanks(): Promise<Bank[]> {
  return mockCall(banks);
}

export function getRecipients(): Promise<Recipient[]> {
  return mockCall(stored(), []);
}

export async function resolveAccount(input: AccountLookup): Promise<ResolvedAccount> {
  const { accountNumber, bankId } = accountLookupSchema.parse(input);
  const saved = stored().find(
    (recipient) => recipient.accountNumber === accountNumber && recipient.bankId === bankId
  );
  if (saved) return mockCall({ name: saved.name });
  if (accountNumber.endsWith(MISSING_SUFFIX)) {
    await mockCall(null);
    throw new Error("We couldn't find this account. Check the number and the bank.");
  }
  const index = [...accountNumber].reduce((sum, digit) => sum + Number(digit), 0);
  return mockCall({ name: accountNames[index % accountNames.length] ?? "Account holder" });
}

export function saveRecipient(input: Omit<Recipient, "id">): Promise<Recipient[]> {
  const recipient = recipientSchema.parse({
    ...input,
    id: `r-${input.bankId}-${input.accountNumber}`,
  });
  const rest = stored().filter((saved) => saved.id !== recipient.id);
  const next = [recipient, ...rest].slice(0, 30);
  writeDevice(KEY, next);
  return mockCall(next);
}
