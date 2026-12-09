import { streamEventSchema } from "./schema";

// reads Vivid's event stream and hands each piece of the answer to onToken; resolves with the whole answer
export async function readAnswer(
  stream: ReadableStream<Uint8Array>,
  onToken: (text: string) => void
): Promise<string> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let answer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const parsed = streamEventSchema.safeParse(JSON.parse(line.slice(6)));
      if (!parsed.success) continue;
      const event = parsed.data;
      if (event.type === "error") throw new Error(event.message);
      if (event.type === "token") {
        answer += event.content;
        onToken(event.content);
      }
    }
  }
  if (!answer) throw new Error("Vivid didn't answer. Try again.");
  return answer;
}
