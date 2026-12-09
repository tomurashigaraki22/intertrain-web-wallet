import { SAVED_CARDS_DB, SAVED_CARDS_KEY, forgetDeviceData } from "@/lib/device-data";
import { cardBrand } from "./card";

export type CardOnFile = { number: string; expiryMonth: string; expiryYear: string };
export type SavedCard = {
  id: string;
  brand: string;
  last4: string;
  expiryMonth: string;
  expiryYear: string;
};
type Stored = SavedCard & { iv: string; sealed: string; savedAt: number };
export type KeyFor = () => Promise<CryptoKey>;

const MAX_CARDS = 5;
const KEY_ID = "card-key";

const toBase64 = (bytes: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)));
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

function request<T>(req: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("This phone couldn't open its card store."));
  });
}

// a key the browser keeps and never lets any script read out
export const deviceKey: KeyFor = async () => {
  const open = indexedDB.open(SAVED_CARDS_DB, 1);
  open.onupgradeneeded = () => open.result.createObjectStore("keys");
  const db = await request(open);
  const found = await request(db.transaction("keys").objectStore("keys").get(KEY_ID));
  if (found instanceof CryptoKey) return found;
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);
  await request(db.transaction("keys", "readwrite").objectStore("keys").put(key, KEY_ID));
  return key;
};

function read(): Stored[] {
  const raw = localStorage.getItem(SAVED_CARDS_KEY);
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as Stored[]) : [];
}

const write = (cards: Stored[]) => localStorage.setItem(SAVED_CARDS_KEY, JSON.stringify(cards));

const isLive = (c: SavedCard, now: Date) =>
  new Date(2000 + Number(c.expiryYear), Number(c.expiryMonth), 1) > now;

export function listSavedCards(now = new Date()): SavedCard[] {
  return read()
    .filter((c) => isLive(c, now))
    .map(({ id, brand, last4, expiryMonth, expiryYear }) => ({
      id,
      brand,
      last4,
      expiryMonth,
      expiryYear,
    }));
}

// only the number and expiry are kept, whatever else the caller passes
export async function saveCard(card: CardOnFile, keyFor: KeyFor = deviceKey, now = new Date()) {
  const plain = { number: card.number, expiryMonth: card.expiryMonth, expiryYear: card.expiryYear };
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await keyFor(),
    new TextEncoder().encode(JSON.stringify(plain))
  );
  const entry: Stored = {
    id: crypto.randomUUID(),
    brand: cardBrand(plain.number),
    last4: plain.number.slice(-4),
    expiryMonth: plain.expiryMonth,
    expiryYear: plain.expiryYear,
    iv: toBase64(iv),
    sealed: toBase64(sealed),
    savedAt: now.getTime(),
  };
  const same = (c: Stored) =>
    c.brand === entry.brand &&
    c.last4 === entry.last4 &&
    c.expiryMonth === entry.expiryMonth &&
    c.expiryYear === entry.expiryYear;
  const kept = read().filter((c) => !same(c) && isLive(c, now));
  write([entry, ...kept].slice(0, MAX_CARDS));
}

export async function openSavedCard(id: string, keyFor: KeyFor = deviceKey): Promise<CardOnFile> {
  const card = read().find((c) => c.id === id);
  if (!card) throw new Error("That card isn't saved on this phone any more.");
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(card.iv) },
    await keyFor(),
    fromBase64(card.sealed)
  );
  return JSON.parse(new TextDecoder().decode(plain)) as CardOnFile;
}

export function removeSavedCard(id: string) {
  write(read().filter((c) => c.id !== id));
}

export const wipeSavedCards = forgetDeviceData;
