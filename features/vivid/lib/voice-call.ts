export type VoiceState = "ready" | "listening" | "speaking" | "processing";

export type VoiceCall = {
  hangUp: () => void;
  cutIn: () => void;
  levels: () => Uint8Array;
};

const STATES: Record<string, VoiceState> = {
  "input_audio_buffer.speech_started": "listening",
  "input_audio_buffer.speech_stopped": "processing",
  "output_audio_buffer.started": "speaking",
  "output_audio_buffer.stopped": "ready",
};

export function stateFor(type: string): VoiceState | null {
  return STATES[type] ?? null;
}

// one WebRTC call: the phone streams the mic, Vivid answers with audio and events on a data channel.
// The audio context comes from the tap that started the call, since iPhone only starts audio from a tap.
export async function startVoiceCall(
  token: string,
  connect: (token: string, offer: string) => Promise<string>,
  audio: AudioContext,
  onState: (state: VoiceState) => void
): Promise<VoiceCall> {
  const mic = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const peer = new RTCPeerConnection();
  const speaker = new Audio();
  speaker.autoplay = true;
  const analyser = audio.createAnalyser();
  analyser.fftSize = 512;
  let bins = new Uint8Array(0);
  peer.ontrack = (event) => {
    const stream = event.streams[0];
    if (!stream) return;
    speaker.srcObject = stream;
    audio.createMediaStreamSource(stream).connect(analyser);
  };
  for (const track of mic.getTracks()) peer.addTrack(track, mic);
  const events = peer.createDataChannel("oai-events");
  events.onmessage = (message) => {
    const type = (JSON.parse(String(message.data)) as { type?: string }).type ?? "";
    const state = stateFor(type);
    if (state) onState(state);
  };
  const hangUp = () => {
    peer.close();
    for (const track of mic.getTracks()) track.stop();
    speaker.srcObject = null;
  };
  try {
    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    const answer = await connect(token, offer.sdp ?? "");
    await peer.setRemoteDescription({ type: "answer", sdp: answer });
  } catch (failure) {
    hangUp();
    throw failure;
  }
  return {
    hangUp,
    cutIn: () => {
      if (events.readyState !== "open") return;
      events.send(JSON.stringify({ type: "response.cancel" }));
      events.send(JSON.stringify({ type: "output_audio_buffer.clear" }));
      onState("listening");
    },
    levels: () => {
      if (bins.length !== analyser.frequencyBinCount)
        bins = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(bins);
      return bins;
    },
  };
}
