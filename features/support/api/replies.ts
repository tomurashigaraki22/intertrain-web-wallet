import type { Language } from "./schema";

export const AGENT = { name: "Tomi", team: "Kash support" } as const;

const GREETINGS: Record<Language, (name: string) => string> = {
  en: (name) => `Hi ${name}, I'm Tomi from Kash support. How can I help today?`,
  pcm: (name) => `How far ${name}! Na Tomi from Kash support. Wetin I fit do for you today?`,
  yo: (name) =>
    `Ẹ n lẹ ${name}! Tomi ni mi láti Kash support. Báwo ni mo ṣe lè ràn yín lọ́wọ́ lónìí?`,
  ha: (name) => `Sannu ${name}! Ni ce Tomi daga Kash support. Ta yaya zan taimaka maka yau?`,
  ig: (name) => `Ndewo ${name}! Abụ m Tomi si Kash support. Kedu ka m ga-esi nyere gị aka taa?`,
  fr: (name) => `Bonjour ${name}, je suis Tomi du support Kash. Comment puis-je vous aider ?`,
};

export function greetingFor(language: Language, firstName: string) {
  return GREETINGS[language](firstName.trim() || "there");
}

// first match wins, so the more specific topics come first
const TOPICS: { words: RegExp; reply: string }[] = [
  {
    words: /\b(pin|passkey|recovery|locked|lock(ed)? out|password)\b/i,
    reply:
      "Your PIN and recovery words are yours alone, so never share them, not even with us. Locked out? Tap Forgot your PIN on the unlock screen and use your 12 words.",
  },
  {
    words: /\b(scam|fraud|stolen|hack(ed)?|someone asked)\b/i,
    reply:
      "Thanks for telling us. Freeze your Kash Card from the Cards tab now, then tell me what happened and when. I'll stay with you until it's sorted.",
  },
  {
    words: /\b(transfer|pending|sent|hasn't arrived|not received|phoenix)\b/i,
    reply:
      "Transfers to Phoenix MFB usually land within minutes. If yours has been pending for more than 30 minutes, attach it here with the paperclip and I'll trace it with the bank.",
  },
  {
    words: /\b(top ?up|add money|deposit|fund(ing)?|espees|esp)\b/i,
    reply:
      "Sorry about that. Was it a naira bank transfer or an Espees top-up? Tell me the amount and roughly when, and I'll check where it is.",
  },
  {
    words: /\b(card|declined|freeze|frozen)\b/i,
    reply:
      "Happy to help with your Kash Card. Is it about funding it, a declined payment, or freezing or replacing the card?",
  },
  {
    words: /\b(airtime|data|electricity|token|dstv|gotv|bill)\b/i,
    reply:
      "Bills usually arrive within a minute. If a token or recharge hasn't come through, attach the payment and I'll resend it or refund you.",
  },
];

export function replyFor(text: string, reference?: string) {
  if (reference) {
    return `Thanks, I can see ${reference.toUpperCase()}. I'm checking it now and will update you right here.`;
  }
  const match = TOPICS.find((topic) => topic.words.test(text));
  return (
    match?.reply ??
    "Thanks, I've got that. Give me a moment to look into it. You'll get a notification when I reply."
  );
}

export const WINDOW_LABEL = {
  morning: "between 8am and 12pm",
  afternoon: "between 12pm and 4pm",
  evening: "between 4pm and 8pm",
} as const;
