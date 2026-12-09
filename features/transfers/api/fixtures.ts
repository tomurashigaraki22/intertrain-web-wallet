import type { Bank, Recipient } from "./schema";

// Kash pays out to one bank for now: Phoenix Microfinance Bank (phoenixmfb.ng)
export const banks: Bank[] = [
  { id: "044", name: "Access Bank" },
  { id: "058", name: "GTBank" },
  { id: "50515", name: "Moniepoint MFB" },
  { id: "999992", name: "OPay" },
  { id: "phoenix", name: "Phoenix MFB" },
  { id: "033", name: "United Bank for Africa" },
];

export const savedRecipients: Recipient[] = [
  { id: "r-1", name: "Tunde Bakare", accountNumber: "0123456789", bankId: "phoenix" },
  { id: "r-2", name: "Chioma Okafor", accountNumber: "2084416730", bankId: "phoenix" },
  { id: "r-3", name: "Emeka Nwosu", accountNumber: "8130045521", bankId: "phoenix" },
];

// names the mock lookup hands out, picked by the account number
export const accountNames = [
  "Ngozi Adeyemi",
  "Ibrahim Musa",
  "Funke Akindele",
  "Kelechi Eze",
  "Aisha Bello",
  "Segun Oladipo",
  "Blessing Okon",
  "Yusuf Garba",
];

// any number ending in 0000 is treated as not found, so the error path is easy to see
export const MISSING_SUFFIX = "0000";
