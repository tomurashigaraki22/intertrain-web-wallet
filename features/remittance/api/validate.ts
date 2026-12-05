import type { Corridor, MethodId, NewAbroadRecipient } from "./schema";

export type RecipientField = "name" | "provider" | "account" | "sortCode";

const ACCOUNT: Record<string, { pattern: RegExp; message: string }> = {
  "GH:mobile_money": {
    pattern: /^0\d{9}$/,
    message: "Ghana mobile numbers have 10 digits, like 024 123 4567.",
  },
  "GH:bank": { pattern: /^\d{10,16}$/, message: "Ghana account numbers have 10 to 16 digits." },
  "KE:mobile_money": {
    pattern: /^0[17]\d{8}$/,
    message: "M-Pesa numbers have 10 digits, like 0712 345 678.",
  },
  "KE:bank": { pattern: /^\d{10,14}$/, message: "Kenya account numbers have 10 to 14 digits." },
  "ZA:bank": {
    pattern: /^\d{9,11}$/,
    message: "South African account numbers have 9 to 11 digits.",
  },
  "GB:bank": { pattern: /^\d{8}$/, message: "UK account numbers have 8 digits." },
};

export function methodLabel(corridor: Corridor, method: MethodId) {
  if (method === "bank") return "Bank account";
  return corridor.id === "KE" ? "M-Pesa" : "Mobile money";
}

// one message per field, written for the person filling the form
export function recipientProblems(
  corridor: Corridor,
  input: Omit<NewAbroadRecipient, "corridor">
): Partial<Record<RecipientField, string>> {
  const problems: Partial<Record<RecipientField, string>> = {};
  const name = input.name.trim();
  if (name.length < 3 || !name.includes(" "))
    problems.name = "Enter their full name, as it shows on the account.";
  const providers = corridor.providers[input.method];
  if (providers?.length && !input.provider)
    problems.provider =
      input.method === "bank" ? "Pick their bank." : "Pick their mobile money network.";
  const rule = ACCOUNT[`${corridor.id}:${input.method}`];
  if (rule && !rule.pattern.test(input.account)) problems.account = rule.message;
  if (corridor.id === "GB" && !/^\d{6}$/.test(input.sortCode ?? ""))
    problems.sortCode = "Sort codes have 6 digits, like 20-00-00.";
  return problems;
}
