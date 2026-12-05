import type { Network } from "../api/schema";

const PREFIXES: Record<Network, string[]> = {
  mtn: [
    "0803",
    "0806",
    "0703",
    "0706",
    "0813",
    "0816",
    "0810",
    "0814",
    "0903",
    "0906",
    "0913",
    "0916",
    "0704",
    "07025",
    "07026",
  ],
  airtel: ["0802", "0808", "0708", "0812", "0701", "0902", "0901", "0904", "0907", "0912"],
  glo: ["0805", "0807", "0705", "0815", "0811", "0905", "0915"],
  "9mobile": ["0809", "0818", "0817", "0909", "0908"],
};

export const NETWORK_NAME: Record<Network, string> = {
  mtn: "MTN",
  airtel: "Airtel",
  glo: "Glo",
  "9mobile": "9mobile",
};

// a guess from the prefix; ported numbers keep their old prefix, so the person can change it
export function detectNetwork(phone: string): Network | null {
  const match = (Object.keys(PREFIXES) as Network[]).find((network) =>
    PREFIXES[network].some((prefix) => phone.startsWith(prefix))
  );
  return match ?? null;
}

export function formatPhone(digits: string) {
  return [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7, 11)].filter(Boolean).join(" ");
}

export function maskPhone(digits: string) {
  return `${digits.slice(0, 4)} *** ${digits.slice(7)}`;
}
