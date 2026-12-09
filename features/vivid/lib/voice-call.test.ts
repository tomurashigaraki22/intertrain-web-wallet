import { describe, expect, it } from "vitest";
import { stateFor } from "./voice-call";

describe("what a voice call shows", () => {
  it("follows the call the way the WorldStreet dashboard does", () => {
    expect(stateFor("input_audio_buffer.speech_started")).toBe("listening");
    expect(stateFor("input_audio_buffer.speech_stopped")).toBe("processing");
    expect(stateFor("output_audio_buffer.started")).toBe("speaking");
    expect(stateFor("output_audio_buffer.stopped")).toBe("ready");
    expect(stateFor("response.text.delta")).toBeNull();
  });
});
