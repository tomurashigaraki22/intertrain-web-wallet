// what the app keeps on this phone for the person beyond the wallet; removing the wallet wipes it
export const SAVED_CARDS_KEY = "kash.saved-cards.v1";
export const SAVED_CARDS_DB = "kash-saved-cards";

export function forgetDeviceData() {
  localStorage.removeItem(SAVED_CARDS_KEY);
  if (typeof indexedDB !== "undefined") indexedDB.deleteDatabase(SAVED_CARDS_DB);
}
