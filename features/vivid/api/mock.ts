import { askSchema } from "./schema";

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const REPLY =
  "Spend is your naira balance for bills and payments. Kash is what you hold. To move Kash into Spend, tap Move on your Kash card on Home.";

export async function startChat(): Promise<string> {
  await delay(300);
  return "mock-chat";
}

export async function ask(_chatId: string, content: string, onToken: (text: string) => void) {
  askSchema.parse({ content });
  for (const word of REPLY.split(" ")) {
    await delay(30);
    onToken(`${word} `);
  }
  return REPLY;
}

export async function startVoice(): Promise<string> {
  await delay(300);
  throw new Error("Voice calls need the live service.");
}

export async function connectVoice(): Promise<string> {
  throw new Error("Voice calls need the live service.");
}
