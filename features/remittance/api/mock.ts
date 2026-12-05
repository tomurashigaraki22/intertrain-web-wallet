import { mockCall } from "@/api/mock-call";
import { readDevice, writeDevice } from "@/api/mock-device";
import { corridors, rates, savedAbroadRecipients } from "./fixtures";
import { quoteFor } from "./quote";
import {
  quoteInputSchema,
  recipientSchema,
  type AbroadQuote,
  type AbroadRecipient,
  type Corridor,
  type CorridorId,
  type NewAbroadRecipient,
} from "./schema";

const KEY = "kash.mock.abroad-recipients.v1";

function stored(): AbroadRecipient[] {
  return readDevice<AbroadRecipient[]>(KEY) ?? savedAbroadRecipients;
}

export function getCorridors(): Promise<Corridor[]> {
  return mockCall(corridors);
}

// kobo per 1 unit of each corridor's currency, for the country list
export function getRates(): Promise<Record<CorridorId, bigint>> {
  return mockCall(rates);
}

export function getAbroadRecipients(): Promise<AbroadRecipient[]> {
  return mockCall(stored(), []);
}

export function getAbroadQuote(input: {
  corridor: CorridorId;
  kobo: bigint;
}): Promise<AbroadQuote> {
  const { corridor, kobo } = quoteInputSchema.parse(input);
  const found = corridors.find((item) => item.id === corridor);
  if (!found) return Promise.reject(new Error("We don't send to that country yet."));
  return mockCall(quoteFor(found, kobo, rates[corridor]));
}

// the same person and account again replaces the old entry instead of adding a twin
export function saveAbroadRecipient(input: NewAbroadRecipient): Promise<AbroadRecipient[]> {
  const recipient = recipientSchema.parse({ ...input, id: `ar-${Date.now()}` });
  const others = stored().filter(
    (item) => !(item.corridor === recipient.corridor && item.account === recipient.account)
  );
  const next = [recipient, ...others].slice(0, 12);
  writeDevice(KEY, next);
  return mockCall(next);
}
