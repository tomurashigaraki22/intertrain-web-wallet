import type { Bank, Recipient } from "./schema";

export const banks: Bank[] = [
  { id: "access", name: "Access Bank" },
  { id: "gtbank", name: "GTBank" },
  { id: "zenith", name: "Zenith Bank" },
  { id: "firstbank", name: "First Bank" },
  { id: "uba", name: "UBA" },
  { id: "fidelity", name: "Fidelity Bank" },
  { id: "fcmb", name: "FCMB" },
  { id: "sterling", name: "Sterling Bank" },
  { id: "wema", name: "Wema Bank" },
  { id: "stanbic", name: "Stanbic IBTC" },
  { id: "union", name: "Union Bank" },
  { id: "kuda", name: "Kuda" },
  { id: "opay", name: "OPay" },
  { id: "moniepoint", name: "Moniepoint" },
  { id: "palmpay", name: "PalmPay" },
];

export const savedRecipients: Recipient[] = [
  { id: "r-1", name: "Tunde Bakare", accountNumber: "0123456789", bankId: "gtbank" },
  { id: "r-2", name: "Chioma Okafor", accountNumber: "2084416730", bankId: "kuda" },
  { id: "r-3", name: "Emeka Nwosu", accountNumber: "8130045521", bankId: "opay" },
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
