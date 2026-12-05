"use client";

import { CopyIcon, MessageCircleIcon, SendIcon } from "@worldstreet/icons";
import Link from "next/link";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { ticketInputSchema, topics, type Ticket, type Topic } from "../api/schema";
import { useCreateTicket, useTickets } from "../hooks/use-support";
import { ChoiceChip } from "./choice-chip";
import { Field } from "./field";
import { SuccessPanel } from "./success-panel";

const TOPIC_LABEL: Record<Topic, string> = {
  payments: "Payments",
  card: "Kash Card",
  account: "My account",
  security: "Security",
  other: "Something else",
};

const MIN = 20;
const MAX = 2000;
const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short" });

type Errors = Partial<Record<"topic" | "subject" | "message" | "reference", string>>;

function copy(text: string) {
  navigator.clipboard
    .writeText(text)
    .then(() => toast.success("Ticket number copied"))
    .catch(() => toast.error("Couldn't copy", { description: `Your ticket is ${text}.` }));
}

function Sent({ ticket, onDone }: { ticket: Ticket; onDone: () => void }) {
  return (
    <FlowScreen
      onBack={onDone}
      title="Email support"
      footer={
        <Button size="xl" className="w-full" onClick={onDone}>
          Back to help
        </Button>
      }
    >
      <SuccessPanel
        title="We've got your message"
        detail="We'll reply in the app and by email within a day."
        steps={[
          "A support person reads it, usually within a few hours.",
          "We reply here in the app and by email, within a day.",
          `Quote ${ticket.id} if you contact us again about this.`,
        ]}
      >
        <button
          type="button"
          onClick={() => copy(ticket.id)}
          className="press flex cursor-pointer items-center gap-2 rounded-pill bg-surface-default px-4 py-2 font-mono type-body font-semibold tracking-wide transition-[scale,background-color] hover:bg-surface-hover"
        >
          {ticket.id}
          <CopyIcon aria-hidden className="size-glyph-sm text-fg-muted" />
          <span className="sr-only">Copy the ticket number</span>
        </button>
      </SuccessPanel>
    </FlowScreen>
  );
}

function RecentTickets() {
  const tickets = useTickets();
  if (!tickets.data?.length) return null;
  return (
    <section aria-labelledby="your-messages" className="flex flex-col gap-2">
      <h2 id="your-messages" className="px-1 type-label text-fg-secondary">
        Your messages
      </h2>
      <ul className="flex flex-col rounded-dialog bg-surface-default px-4">
        {tickets.data.slice(0, 3).map((ticket) => (
          <li
            key={ticket.id}
            className="flex items-center justify-between gap-3 border-b border-line-subtle py-3 last:border-b-0"
          >
            <span className="flex min-w-0 flex-col">
              <span className="truncate type-body-sm font-medium">
                {ticket.subject || TOPIC_LABEL[ticket.topic]}
              </span>
              <span className="type-caption text-fg-muted">
                {ticket.id} · {when.format(new Date(ticket.createdAt))}
              </span>
            </span>
            <span className="shrink-0 rounded-pill bg-warning-bg-subtle px-2.5 py-1 type-caption font-medium text-warning-text">
              {ticket.status === "open" ? "Waiting for us" : "Answered"}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TicketForm({ onBack }: { onBack: () => void }) {
  const create = useCreateTicket();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  if (create.data) return <Sent ticket={create.data} onDone={onBack} />;

  const submit = () => {
    const parsed = ticketInputSchema.safeParse({
      topic: topic ?? undefined,
      subject: subject || undefined,
      message,
      reference: reference || undefined,
    });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Errors;
        next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    create.mutate(parsed.data, {
      onError: (error) => toast.error("Message not sent", { description: error.message }),
    });
  };

  const length = message.trim().length;

  return (
    <FlowScreen
      onBack={onBack}
      title="Email support"
      description="Tell us what happened. We reply in the app and by email, within a day."
      footer={
        <>
          <Button
            size="xl"
            className="w-full"
            isLoading={create.isPending}
            iconStart={<SendIcon aria-hidden />}
            onClick={submit}
          >
            {create.isPending ? "Sending…" : "Send message"}
          </Button>
          <Button variant="ghost" size="lg" className="w-full text-fg-secondary" asChild>
            <Link href="/help/chat/">
              <MessageCircleIcon aria-hidden />
              Need it faster? Chat with us
            </Link>
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <Field label="What's it about?" error={errors.topic}>
          <div role="radiogroup" aria-label="Topic" className="flex flex-wrap gap-2">
            {topics.map((option) => (
              <ChoiceChip
                key={option}
                isOn={topic === option}
                onClick={() => {
                  setTopic(option);
                  setErrors((current) => ({ ...current, topic: undefined }));
                }}
              >
                {TOPIC_LABEL[option]}
              </ChoiceChip>
            ))}
          </div>
        </Field>

        <Field
          label={
            <>
              Subject <span className="font-normal text-fg-muted">(optional)</span>
            </>
          }
          error={errors.subject}
        >
          <Input
            value={subject}
            maxLength={80}
            placeholder="e.g. My transfer is still pending"
            onChange={(event) => setSubject(event.target.value)}
            className="h-control-lg"
          />
        </Field>

        <Field
          label="Your message"
          error={errors.message}
          hint={
            <span className={cn("tabular-nums", length > 0 && length < MIN && "text-fg-secondary")}>
              {length < MIN ? `${MIN - length} more characters to go` : `${length} / ${MAX}`}
            </span>
          }
        >
          <textarea
            value={message}
            maxLength={MAX}
            rows={5}
            placeholder="What happened, when, and how much was involved?"
            onChange={(event) => {
              setMessage(event.target.value);
              setErrors((current) => ({ ...current, message: undefined }));
            }}
            aria-invalid={errors.message ? true : undefined}
            className="w-full resize-none rounded-control bg-surface-hover px-control-x py-3 type-body text-fg placeholder:text-fg-muted aria-invalid:bg-error-bg-subtle"
          />
        </Field>

        <Field
          label={
            <>
              Transaction reference <span className="font-normal text-fg-muted">(optional)</span>
            </>
          }
          hint="Find it on the receipt or in Activity. It starts with KSH."
          error={errors.reference}
        >
          <Input
            value={reference}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            placeholder="KSH6493312726"
            onChange={(event) => {
              setReference(event.target.value);
              setErrors((current) => ({ ...current, reference: undefined }));
            }}
            aria-invalid={errors.reference ? true : undefined}
            className="h-control-lg font-mono tracking-wide"
          />
        </Field>

        <RecentTickets />
      </div>
    </FlowScreen>
  );
}
