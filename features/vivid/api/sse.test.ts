import { describe, expect, it } from "vitest";
import { readAnswer } from "./sse";

function streamOf(...chunks: string[]) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

describe("readAnswer", () => {
  it("joins tokens split across chunks", async () => {
    const seen: string[] = [];
    const answer = await readAnswer(
      streamOf(
        'data: {"type":"token","content":"Hel"}\n\ndata: {"type":"tok',
        'en","content":"lo"}\n\ndata: {"type":"done"}\n\n'
      ),
      (t) => seen.push(t)
    );
    expect(answer).toBe("Hello");
    expect(seen).toEqual(["Hel", "lo"]);
  });

  it("throws Vivid's error", async () => {
    await expect(
      readAnswer(streamOf('data: {"type":"error","message":"Vivid is busy."}\n\n'), () => {})
    ).rejects.toThrow("Vivid is busy.");
  });

  it("throws when nothing came back", async () => {
    await expect(readAnswer(streamOf('data: {"type":"done"}\n\n'), () => {})).rejects.toThrow(
      "didn't answer"
    );
  });
});
