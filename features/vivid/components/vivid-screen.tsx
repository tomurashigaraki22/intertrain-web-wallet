"use client";

import { ArrowLeftIcon, ArrowUpIcon, PhoneIcon, ShieldCheckIcon } from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { VividMessage } from "../api/schema";
import { useVividChat } from "../hooks/use-vivid-chat";
import { VividGlobe } from "./vivid-globe";
import { useVividVoice } from "./vivid-voice";

const STARTERS = [
  "How do I move Kash to Spend?",
  "How do I give an offering?",
  "What is a church tag?",
  "How do I pay a bill?",
];

// the same globe as the WorldStreet dashboards, still where it repeats down the chat
function VividMark({ size = 32, still = false }: { size?: number; still?: boolean }) {
  return <VividGlobe size={size} still={still} backdrop />;
}

function Bubble({ message, answering }: { message: VividMessage; answering: boolean }) {
  const reduced = useReducedMotion() ?? false;
  const mine = message.from === "you";
  return (
    <motion.li
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", visualDuration: 0.3, bounce: 0.15 }}
      className={cn("flex items-end gap-2", mine && "flex-row-reverse")}
    >
      {!mine && <VividMark still />}
      <div
        className={cn(
          "max-w-4/5 rounded-dialog px-4 py-2.5 type-body-sm text-pretty whitespace-pre-wrap",
          mine
            ? "rounded-br-md bg-brand-solid text-brand-on-solid"
            : "rounded-bl-md bg-surface-default text-fg"
        )}
      >
        {message.text || (answering ? <span className="text-fg-muted">Thinking…</span> : null)}
      </div>
    </motion.li>
  );
}

export function VividScreen({ firstName, onBack }: { firstName: string; onBack: () => void }) {
  const { messages, answering, error, ask } = useVividChat();
  const voice = useVividVoice();
  const isOnCall = voice.status !== "idle" && voice.status !== "error";
  const [draft, setDraft] = useState("");
  const [lastQuestion, setLastQuestion] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const lastText = messages.at(-1)?.text.length ?? 0;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages.length, lastText, error]);

  const submit = (text: string) => {
    if (!text.trim() || answering) return;
    setDraft("");
    setLastQuestion(text);
    void ask(text);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit(draft);
  };

  return (
    <main className="mx-auto flex h-dvh w-full max-w-phone flex-col bg-canvas text-fg">
      <header className="flex items-center gap-3 border-b border-line-subtle px-3 pt-[max(env(safe-area-inset-top),0.5rem)] pb-3">
        <button
          type="button"
          aria-label="Back"
          onClick={onBack}
          className="press grid size-11 cursor-pointer place-items-center rounded-pill transition-[background-color,scale] hover:bg-surface-hover"
        >
          <ArrowLeftIcon aria-hidden className="size-icon-md" />
        </button>
        <VividMark size={40} />
        <span className="flex min-w-0 flex-col">
          <span className="type-body font-semibold">Vivid</span>
          <span className="truncate type-caption text-fg-muted">Answers about Kash, any time</span>
        </span>
        <button
          type="button"
          aria-label="Talk to Vivid"
          disabled={isOnCall}
          onClick={() => voice.start(firstName)}
          className="press ml-auto grid size-11 cursor-pointer place-items-center rounded-pill bg-surface-default transition-[background-color,scale] hover:bg-surface-hover disabled:opacity-disabled"
        >
          <PhoneIcon aria-hidden className="size-icon-sm" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        <p className="mx-auto mb-5 flex max-w-xs items-start gap-2 rounded-card bg-surface-default px-3 py-2.5 type-caption text-fg-secondary">
          <ShieldCheckIcon aria-hidden className="mt-0.5 size-glyph-md shrink-0 text-brand-text" />
          Vivid can&apos;t see your balance or move money. Never share your PIN or recovery words.
        </p>

        {messages.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <VividMark size={48} />
            <p className="type-heading-3">Ask Vivid</p>
            <p className="max-w-xs type-body-sm text-fg-muted">
              How Spend works, giving an offering, paying bills. Ask in your own words.
            </p>
          </div>
        ) : (
          <ol className="flex flex-col gap-3" aria-label="Chat with Vivid" aria-live="polite">
            {messages.map((message) => (
              <Bubble key={message.id} message={message} answering={answering} />
            ))}
          </ol>
        )}

        {error && (
          <div className="mt-4 flex flex-col items-center gap-3 text-center" role="alert">
            <p className="type-body-sm text-error-text">{error}</p>
            <Button variant="secondary" onClick={() => submit(lastQuestion)}>
              Try again
            </Button>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <footer className="flex flex-col gap-2 border-t border-line-subtle bg-canvas px-3 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
        {messages.length === 0 && (
          <div
            className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1"
            aria-label="Suggested questions"
          >
            {STARTERS.map((starter) => (
              <button
                key={starter}
                type="button"
                onClick={() => submit(starter)}
                disabled={answering}
                className="press h-9 shrink-0 cursor-pointer rounded-pill bg-surface-hover px-3.5 type-label-sm text-fg ring-1 ring-line-subtle ring-inset transition-[background-color,scale] hover:bg-surface-strong disabled:opacity-disabled"
              >
                {starter}
              </button>
            ))}
          </div>
        )}
        <form className="flex items-center gap-2" onSubmit={onSubmit}>
          <Input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Ask Vivid"
            aria-label="Ask Vivid"
            maxLength={4000}
            enterKeyHint="send"
            className="h-control-lg flex-1 rounded-pill"
          />
          <Button
            type="submit"
            size="icon-lg"
            aria-label="Send"
            disabled={!draft.trim() || answering}
            className="rounded-pill"
          >
            <ArrowUpIcon aria-hidden />
          </Button>
        </form>
      </footer>
    </main>
  );
}
