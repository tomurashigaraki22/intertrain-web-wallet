"use client";

import {
  ArrowLeftIcon,
  ArrowUpIcon,
  CheckCheckIcon,
  CheckIcon,
  PaperclipIcon,
  ReceiptIcon,
  ShieldCheckIcon,
  XIcon,
} from "@worldstreet/icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { AGENT } from "../api/replies";
import { newMessageSchema, type ChatMessage } from "../api/schema";
import { useConversation, useSendMessage } from "../hooks/use-support";

const QUICK = ["My transfer is pending", "I can't top up", "Card question", "I forgot my PIN"];

const time = new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit", hour12: true });
const day = new Intl.DateTimeFormat("en-NG", { weekday: "long", day: "numeric", month: "long" });

function dayLabel(iso: string) {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return day.format(date);
}

function AgentAvatar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-pill bg-brand-solid type-label-sm text-brand-on-solid",
        className
      )}
    >
      {AGENT.name[0]}
    </span>
  );
}

function TypingDots() {
  const reduced = useReducedMotion() ?? false;
  return (
    <div className="flex items-end gap-2" aria-live="polite">
      <AgentAvatar />
      <span className="flex h-10 items-center gap-1 rounded-dialog rounded-bl-md bg-surface-default px-4">
        <span className="sr-only">{AGENT.name} is typing</span>
        {[0, 1, 2].map((dot) => (
          <motion.span
            key={dot}
            aria-hidden
            className="size-1.5 rounded-pill bg-fg-muted"
            animate={reduced ? undefined : { y: [0, -4, 0], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.15, ease: "easeInOut" }}
          />
        ))}
      </span>
    </div>
  );
}

function Bubble({ message, isRead }: { message: ChatMessage; isRead: boolean }) {
  const reduced = useReducedMotion() ?? false;
  const mine = message.from === "you";
  const Tick = isRead ? CheckCheckIcon : CheckIcon;
  return (
    <motion.li
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", visualDuration: 0.3, bounce: 0.15 }}
      className={cn("flex items-end gap-2", mine && "flex-row-reverse")}
    >
      {!mine && <AgentAvatar className="mb-6" />}
      <div className={cn("flex max-w-4/5 flex-col gap-1", mine && "items-end")}>
        <div
          className={cn(
            "flex flex-col gap-2 rounded-dialog px-4 py-2.5 type-body-sm text-pretty",
            mine
              ? "rounded-br-md bg-brand-solid text-brand-on-solid"
              : "rounded-bl-md bg-surface-default text-fg"
          )}
        >
          {message.reference && (
            <span className="flex items-center gap-1.5 rounded-control bg-canvas/15 px-2 py-1 fs-13 font-medium">
              <ReceiptIcon aria-hidden className="size-glyph-sm" />
              {message.reference}
            </span>
          )}
          {message.text}
        </div>
        <span className="flex items-center gap-1 px-1 type-caption text-fg-muted">
          {time.format(new Date(message.at))}
          {mine && (
            <>
              <Tick
                aria-hidden
                className={cn("size-glyph-sm", isRead ? "text-brand-text" : "text-fg-muted")}
              />
              <span className="sr-only">{isRead ? "Read" : "Sent"}</span>
            </>
          )}
        </span>
      </div>
    </motion.li>
  );
}

function AttachSheet({
  isOpen,
  onOpenChange,
  onAttach,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onAttach: (reference: string) => void;
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const attach = () => {
    const parsed = newMessageSchema.shape.reference.safeParse(value);
    if (!parsed.success || !parsed.data) {
      setError(parsed.error?.issues[0]?.message ?? "Paste the reference from the receipt.");
      return;
    }
    onAttach(parsed.data.toUpperCase());
    setValue("");
    onOpenChange(false);
  };
  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        <SheetHeader className="p-0 text-left">
          <SheetTitle className="type-heading-3">Attach a transaction</SheetTitle>
          <SheetDescription className="type-body-sm text-fg-muted">
            Open it in Activity, tap the reference to copy it, then paste it here so we can find it
            fast.
          </SheetDescription>
        </SheetHeader>
        <form
          className="mt-6 flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            attach();
          }}
        >
          <label className="flex flex-col gap-2">
            <span className="type-label text-fg-secondary">Reference</span>
            <Input
              value={value}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              placeholder="KSH6493312726"
              onChange={(event) => {
                setValue(event.target.value);
                setError(null);
              }}
              aria-invalid={error ? true : undefined}
              className="h-control-lg font-mono tracking-wide"
            />
          </label>
          <p aria-live="polite" className="min-h-5 type-body-sm text-error-text">
            {error}
          </p>
          <Button type="submit" size="xl" iconStart={<PaperclipIcon aria-hidden />}>
            Attach
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function ChatScreen({
  firstName,
  initialDraft = "",
  onBack,
}: {
  firstName: string;
  initialDraft?: string;
  onBack: () => void;
}) {
  const conversation = useConversation(firstName);
  const send = useSendMessage();
  const [draft, setDraft] = useState(initialDraft);
  const [reference, setReference] = useState<string | null>(null);
  const [isAttaching, setIsAttaching] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const messages = conversation.data?.messages ?? [];
  const hasWritten = messages.some((message) => message.from === "you");
  // your messages before the agent's latest reply have been read
  const lastAgent = messages.reduce(
    (last, message, index) => (message.from === "agent" ? index : last),
    -1
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages.length, send.isPending]);

  const submit = (text: string) => {
    const parsed = newMessageSchema.safeParse({ text, reference: reference ?? undefined });
    if (!parsed.success) return;
    setDraft("");
    setReference(null);
    send.mutate(parsed.data, {
      onError: (error) => toast.error("Message not sent", { description: error.message }),
    });
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit(draft || (reference ? "Can you check this transaction?" : ""));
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
        <span className="relative">
          <AgentAvatar className="size-10 type-label" />
          <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-pill bg-success-solid ring-2 ring-canvas" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="type-body font-semibold">{AGENT.name}</span>
          <span className="truncate type-caption text-fg-muted">
            {AGENT.team} · Online, replies in minutes
          </span>
        </span>
      </header>

      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        <p className="mx-auto mb-5 flex max-w-xs items-start gap-2 rounded-card bg-surface-default px-3 py-2.5 type-caption text-fg-secondary">
          <ShieldCheckIcon aria-hidden className="mt-0.5 size-glyph-md shrink-0 text-brand-text" />
          Chats are private. We will never ask for your PIN, passkey or recovery words.
        </p>

        {conversation.isPending ? (
          <div className="flex flex-col gap-3" aria-label="Loading the chat">
            <Skeleton className="h-14 w-3/4 rounded-dialog" />
            <Skeleton className="ml-auto h-10 w-1/2 rounded-dialog" />
          </div>
        ) : conversation.isError ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="type-body font-medium">The chat didn&apos;t load.</p>
            <p className="type-body-sm text-fg-muted">{conversation.error.message}</p>
            <Button variant="secondary" onClick={() => void conversation.refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <ol className="flex flex-col gap-3" aria-label={`Chat with ${AGENT.name}`}>
            {messages.map((message, index) => {
              const label = dayLabel(message.at);
              const previous = messages[index - 1];
              const isNewDay = !previous || dayLabel(previous.at) !== label;
              return (
                <Fragment key={message.id}>
                  {isNewDay && (
                    <li className="mx-auto my-1 rounded-pill bg-surface-default px-3 py-1 type-caption text-fg-muted">
                      {label}
                    </li>
                  )}
                  <Bubble message={message} isRead={index < lastAgent} />
                </Fragment>
              );
            })}
            <AnimatePresence>
              {send.isPending && (
                <motion.li
                  key="typing"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <TypingDots />
                </motion.li>
              )}
            </AnimatePresence>
          </ol>
        )}
        <div ref={endRef} />
      </div>

      <footer className="flex flex-col gap-2 border-t border-line-subtle bg-canvas px-3 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
        {!hasWritten && conversation.isSuccess && (
          <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1" aria-label="Quick replies">
            {QUICK.map((quick) => (
              <button
                key={quick}
                type="button"
                onClick={() => submit(quick)}
                disabled={send.isPending}
                className="press h-9 shrink-0 cursor-pointer rounded-pill bg-surface-hover px-3.5 type-label-sm text-fg ring-1 ring-line-subtle ring-inset transition-[background-color,scale] hover:bg-surface-strong disabled:opacity-disabled"
              >
                {quick}
              </button>
            ))}
          </div>
        )}
        {reference && (
          <span className="flex w-fit items-center gap-1.5 rounded-pill bg-surface-default py-1 pr-1 pl-3 fs-13 font-medium">
            <ReceiptIcon aria-hidden className="size-glyph-sm text-brand-text" />
            {reference}
            <button
              type="button"
              aria-label="Remove the attached transaction"
              onClick={() => setReference(null)}
              className="press grid size-7 cursor-pointer place-items-center rounded-pill hover:bg-surface-hover"
            >
              <XIcon aria-hidden className="size-glyph-sm" />
            </button>
          </span>
        )}
        <form className="flex items-center gap-2" onSubmit={onSubmit}>
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            aria-label="Attach a transaction"
            onClick={() => setIsAttaching(true)}
          >
            <PaperclipIcon aria-hidden />
          </Button>
          <Input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={`Message ${AGENT.name}`}
            aria-label={`Message ${AGENT.name}`}
            maxLength={1000}
            enterKeyHint="send"
            className="h-control-lg flex-1 rounded-pill"
          />
          <Button
            type="submit"
            size="icon-lg"
            aria-label="Send"
            disabled={(!draft.trim() && !reference) || send.isPending}
            className="rounded-pill"
          >
            <ArrowUpIcon aria-hidden />
          </Button>
        </form>
      </footer>

      <AttachSheet isOpen={isAttaching} onOpenChange={setIsAttaching} onAttach={setReference} />
    </main>
  );
}
