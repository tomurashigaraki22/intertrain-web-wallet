export type CardBrand = "Visa" | "Mastercard" | "Verve" | "Card";

export function cardDigits(text: string) {
  return text.replace(/\D/g, "").slice(0, 19);
}

// Verve before Mastercard: some Verve ranges start with 50 and 65, never 51 to 55
export function cardBrand(digits: string): CardBrand {
  if (/^(5060|5061|5078|5079|6500)/.test(digits)) return "Verve";
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/.test(digits)) return "Mastercard";
  return "Card";
}

export function formatCardNumber(digits: string) {
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function passesLuhn(digits: string) {
  if (digits.length < 13) return false;
  let sum = 0;
  for (let index = 0; index < digits.length; index++) {
    let digit = Number(digits[digits.length - 1 - index]);
    if (index % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

export function formatExpiry(text: string) {
  const digits = text.replace(/\D/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

// a card works to the end of its expiry month
export function parseExpiry(text: string, now = new Date()) {
  const match = /^(\d{2})\/(\d{2})$/.exec(text);
  if (!match) return null;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return null;
  const endOfMonth = new Date(year, month, 1);
  return endOfMonth > now ? { month: match[1], year: match[2] } : null;
}

export type CardProblem = { field: "number" | "expiry" | "cvv"; message: string };

export function checkCard(card: { number: string; expiry: string; cvv: string }, now?: Date) {
  const problems: CardProblem[] = [];
  if (!passesLuhn(card.number)) {
    problems.push({ field: "number", message: "Check the card number." });
  }
  if (!parseExpiry(card.expiry, now)) {
    problems.push({ field: "expiry", message: "Check the expiry date." });
  }
  if (!/^\d{3,4}$/.test(card.cvv)) {
    problems.push({ field: "cvv", message: "Enter the 3 digits on the back." });
  }
  return problems;
}
