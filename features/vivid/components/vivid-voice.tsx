"use client";

import { CloseIcon, PhoneEndIcon } from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { vividApi } from "../api";
import { startVoiceCall, type VoiceCall, type VoiceState } from "../lib/voice-call";
import { VividGlobe } from "./vivid-globe";

type Status = "idle" | "connecting" | VoiceState | "error";
type VoiceError = "microphone" | "unavailable";
type Voice = { status: Status; start: (userName: string) => void; end: () => void };

const VoiceContext = createContext<Voice | null>(null);
const NO_LEVELS = new Uint8Array(0);

export function useVividVoice() {
  const voice = useContext(VoiceContext);
  if (!voice) throw new Error("useVividVoice needs VividVoiceProvider");
  return voice;
}

function isMicError(failure: unknown) {
  return (
    failure instanceof DOMException &&
    ["NotAllowedError", "SecurityError", "NotFoundError", "NotReadableError"].includes(failure.name)
  );
}

// mounted once for the whole app, so a call keeps going while the person moves between screens
export function VividVoiceProvider({ children }: { children: ReactNode }) {
  const call = useRef<VoiceCall | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const run = useRef(0);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<VoiceError | null>(null);

  const release = useCallback(() => {
    run.current++;
    call.current?.hangUp();
    call.current = null;
    void audio.current?.close();
    audio.current = null;
  }, []);

  const end = useCallback(() => {
    release();
    setStatus("idle");
    setError(null);
  }, [release]);

  const start = useCallback(
    (userName: string) => {
      if (call.current || status === "connecting") return;
      release();
      const mine = run.current;
      setError(null);
      setStatus("connecting");
      const context = new AudioContext({ latencyHint: "interactive" });
      void context.resume();
      audio.current = context;
      const onState = (next: VoiceState) => run.current === mine && setStatus(next);
      void vividApi
        .startVoice(userName)
        .then((token) => startVoiceCall(token, vividApi.connectVoice, context, onState))
        .then((next) => {
          if (run.current !== mine) return next.hangUp();
          call.current = next;
          setStatus("ready");
        })
        .catch((failure: unknown) => {
          if (run.current !== mine) return;
          release();
          setError(isMicError(failure) ? "microphone" : "unavailable");
          setStatus("error");
        });
    },
    [release, status]
  );

  useEffect(() => {
    if (status !== "error") return;
    const timer = setTimeout(() => setStatus("idle"), 6000);
    return () => clearTimeout(timer);
  }, [status]);

  // the mic must not outlive the tab
  useEffect(() => {
    window.addEventListener("pagehide", end);
    return () => {
      window.removeEventListener("pagehide", end);
      release();
    };
  }, [end, release]);

  const value = useMemo(() => ({ status, start, end }), [status, start, end]);
  return (
    <VoiceContext.Provider value={value}>
      {children}
      {status !== "idle" && (
        <LiveCapsule
          status={status}
          error={error}
          onEnd={end}
          onCutIn={() => call.current?.cutIn()}
          getLevels={() => call.current?.levels() ?? NO_LEVELS}
        />
      )}
    </VoiceContext.Provider>
  );
}

const LABELS: Record<Exclude<Status, "idle" | "error">, [string, string]> = {
  connecting: ["Connecting…", "Getting Vivid on the line"],
  ready: ["Listening", "Just talk. No need to tap."],
  listening: ["Listening…", "Go on, I'm here"],
  speaking: ["Vivid is speaking", "Tap the globe to cut in"],
  processing: ["One moment…", "Checking that for you"],
};

const ERRORS: Record<VoiceError, string> = {
  microphone: "Vivid needs your microphone. Allow it and try again.",
  unavailable: "Vivid's voice isn't available right now. Try again in a moment.",
};

function LiveCapsule({
  status,
  error,
  onEnd,
  onCutIn,
  getLevels,
}: {
  status: Exclude<Status, "idle">;
  error: VoiceError | null;
  onEnd: () => void;
  onCutIn: () => void;
  getLevels: () => Uint8Array;
}) {
  const reduced = useReducedMotion() ?? false;
  const isError = status === "error";
  const [title, sub] = isError ? [ERRORS[error ?? "unavailable"], ""] : LABELS[status];

  return (
    <motion.div
      role={isError ? "alert" : "status"}
      aria-live="polite"
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", visualDuration: 0.35, bounce: 0.15 }}
      className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-50 mx-auto flex max-w-sm items-center gap-3 rounded-pill bg-surface-elevated py-1.5 pr-1.5 pl-1.5 text-fg shadow-overlay"
    >
      <button
        type="button"
        onClick={onCutIn}
        disabled={status !== "speaking"}
        aria-label={status === "speaking" ? "Cut in" : "Vivid"}
        className="press grid size-11 shrink-0 cursor-pointer place-items-center rounded-pill transition-[scale] disabled:cursor-default"
      >
        <VividGlobe
          size={44}
          backdrop
          still={isError}
          active={!isError && status !== "ready"}
          getLevels={getLevels}
          swell={status === "listening" ? 0.25 : 0}
        />
      </button>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={isError ? "line-clamp-2 type-label-sm" : "truncate type-label"}>
          {title}
        </span>
        {sub && <span className="truncate type-caption text-fg-muted">{sub}</span>}
      </span>
      {isError ? (
        <button
          type="button"
          aria-label="Close"
          onClick={onEnd}
          className="press grid size-11 shrink-0 cursor-pointer place-items-center rounded-pill text-fg-muted transition-[background-color,scale] hover:bg-surface-hover"
        >
          <CloseIcon aria-hidden className="size-icon-sm" />
        </button>
      ) : (
        <button
          type="button"
          aria-label="End voice chat"
          onClick={onEnd}
          className="press flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-pill bg-error-solid px-4 type-label text-error-on-solid transition-[scale]"
        >
          <PhoneEndIcon aria-hidden className="size-icon-sm" />
          End
        </button>
      )}
    </motion.div>
  );
}
