import type { Token } from "./chains";
import type { Person, Recent } from "./schema";

export const recents: Recent[] = [
  { username: "tundeb", firstName: "Tunde" },
  { username: "chioma.n", firstName: "Chioma" },
  { username: "emeka", firstName: "Emeka" },
  { username: "zainab.a", firstName: "Zainab" },
  { username: "femi", firstName: "Femi" },
];

export const people: Person[] = [
  { username: "tundeb", firstName: "Tunde", lastName: "Bakare" },
  { username: "chioma.n", firstName: "Chioma", lastName: "Nwosu" },
  { username: "emeka", firstName: "Emeka", lastName: "Okafor" },
  { username: "zainab.a", firstName: "Zainab", lastName: "Abubakar" },
  { username: "femi", firstName: "Femi", lastName: "Adeyemi" },
  { username: "ada", firstName: "Ada", lastName: "Eze" },
  { username: "adebayo", firstName: "Adebayo", lastName: "Ogunleye" },
  { username: "amaka", firstName: "Amaka", lastName: "Obi" },
  { username: "bisi", firstName: "Bisi", lastName: "Lawal" },
  { username: "kelechi", firstName: "Kelechi", lastName: "Iwu" },
  { username: "ngozi.o", firstName: "Ngozi", lastName: "Okonkwo" },
  { username: "seun", firstName: "Seun", lastName: "Alade" },
  { username: "yemi.k", firstName: "Yemi", lastName: "Kuti" },
];

// dollars per token, and what each network costs to use
export const PRICES: Record<Token["symbol"], number> = {
  USDT: 1,
  USDC: 1,
  ETH: 3_580,
  BTC: 97_200,
  SOL: 238,
  BNB: 690,
};

// Dextopus takes a small cut when the token isn't a dollar
export const SWAP_SPREAD = 0.003;
