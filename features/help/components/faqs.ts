export type Topic = "payments" | "cards" | "security" | "account";

export type Faq = { topic: Topic; question: string; answer: string };

export const FAQS: Faq[] = [
  {
    topic: "payments",
    question: "My airtime or data hasn't arrived",
    answer:
      "Most top-ups land within a minute. If it's been longer, open the payment in Activity. If it says Failed, nothing left your balance. If it's still Pending after 10 minutes, tap Report a problem and we'll chase the network for you.",
  },
  {
    topic: "payments",
    question: "What's the difference between Kash ESP and Spend?",
    answer:
      "Kash ESP holds your Kash, the digital currency you save, send and spend anywhere. Spend is your everyday naira for transfers, airtime, data and bills. Cash out moves money from Kash ESP into Spend.",
  },
  {
    topic: "payments",
    question: "Are there fees?",
    answer:
      "Sending Kash to another Kash username is free, and so are airtime and data. Bank transfers cost ₦10 to ₦50 depending on the amount. You always see the exact fee before you approve.",
  },
  {
    topic: "cards",
    question: "Where can I use my Kash Card?",
    answer:
      "Online and in shops wherever card payments are accepted. The virtual card works for online payments the moment it's ready.",
  },
  {
    topic: "cards",
    question: "I think my card details were stolen",
    answer:
      "Freeze the card straight away from Cards. Nothing can be paid with it while it's frozen. Then report the payments you don't recognise from Activity.",
  },
  {
    topic: "security",
    question: "Can Kash see my recovery phrase or PIN?",
    answer:
      "No. Your wallet lives on your phone. Your recovery phrase and PIN never leave it, and nobody at Kash will ever ask for them.",
  },
  {
    topic: "security",
    question: "I forgot my PIN",
    answer:
      "On the lock screen, tap Forgot your PIN and restore with your 12-word recovery phrase. You'll set a new PIN as part of it.",
  },
  {
    topic: "account",
    question: "I lost my phone",
    answer:
      "Install Kash on your new phone, tap I already have an account and enter your recovery phrase. Your money is all there. Without the phrase, nobody can get into the wallet, including us.",
  },
  {
    topic: "account",
    question: "Can I change my username?",
    answer:
      "No. Your username is how people pay you, so it stays the same. You can change your name and avatar from Me.",
  },
];
