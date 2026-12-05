import { notConnected } from "@/api/not-connected";
import type {
  AbroadQuote,
  AbroadRecipient,
  Corridor,
  CorridorId,
  NewAbroadRecipient,
} from "./schema";

export const getCorridors = (): Promise<Corridor[]> => notConnected("Countries");
export const getRates = (): Promise<Record<CorridorId, bigint>> => notConnected("Rates");
export const getAbroadRecipients = (): Promise<AbroadRecipient[]> =>
  notConnected("Saved recipients");
export const getAbroadQuote = (_input: {
  corridor: CorridorId;
  kobo: bigint;
}): Promise<AbroadQuote> => notConnected("Quotes");
export const saveAbroadRecipient = (_input: NewAbroadRecipient): Promise<AbroadRecipient[]> =>
  notConnected("Saving recipients");
