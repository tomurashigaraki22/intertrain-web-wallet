"use client";

import {
  ChevronRightIcon,
  CreditCardIcon,
  MailIcon,
  MessageCircleIcon,
  PhoneIcon,
  SearchIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UserIcon,
  WalletIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { cn } from "@/lib/utils";
import { FAQS, type Topic } from "./faqs";

const TOPICS: { id: Topic; label: string; icon: WorldStreetIcon }[] = [
  { id: "payments", label: "Payments", icon: WalletIcon },
  { id: "cards", label: "Cards", icon: CreditCardIcon },
  { id: "security", label: "Security", icon: ShieldCheckIcon },
  { id: "account", label: "Account", icon: UserIcon },
];

const CONTACT: { label: string; detail: string; icon: WorldStreetIcon; href: string }[] = [
  {
    label: "Chat with us",
    detail: "Replies in about 5 minutes, 24/7",
    icon: MessageCircleIcon,
    href: "/help/chat/",
  },
  { label: "Email support", detail: "Replies within a day", icon: MailIcon, href: "/help/email/" },
  {
    label: "Get a call back",
    detail: "Weekdays, 8am to 8pm",
    icon: PhoneIcon,
    href: "/help/callback/",
  },
];

export function HelpScreen({ onBack }: { onBack: () => void }) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<Topic | null>(null);
  const needle = useDeferredValue(query).trim().toLowerCase();
  const faqs = FAQS.filter(
    (faq) =>
      (!topic || faq.topic === topic) &&
      (!needle || `${faq.question} ${faq.answer}`.toLowerCase().includes(needle))
  );

  return (
    <FlowScreen
      onBack={onBack}
      title="How can we help?"
      description="Answers to common questions, or talk to a person."
    >
      <SearchInput
        aria-label="Search help"
        placeholder="Search, e.g. airtime not received"
        size="lg"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />

      <div className="grid grid-cols-2 gap-3">
        {TOPICS.map(({ id, label, icon: Icon }) => {
          const isChosen = id === topic;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isChosen}
              onClick={() => setTopic(isChosen ? null : id)}
              className={cn(
                "press flex cursor-pointer flex-col items-start gap-5 rounded-card p-4 text-left transition-[background-color,scale]",
                isChosen
                  ? "bg-brand-bg-subtle ring-1 ring-brand-border ring-inset"
                  : "bg-surface-default hover:bg-surface-hover"
              )}
            >
              <span
                className={cn(
                  "grid size-10 place-items-center rounded-pill",
                  isChosen ? "bg-brand-solid text-brand-on-solid" : "bg-surface-elevated text-fg"
                )}
              >
                <Icon aria-hidden className="size-icon-sm" />
              </span>
              <span className="flex flex-col">
                <span className="type-body font-medium">{label}</span>
                <span className="type-caption text-fg-muted">
                  {FAQS.filter((faq) => faq.topic === id).length} answers
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <section aria-labelledby="faqs" className="flex flex-col gap-2">
        <h2 id="faqs" className="px-1 type-label text-fg-secondary">
          {topic
            ? `${TOPICS.find((item) => item.id === topic)?.label} questions`
            : "Common questions"}
        </h2>
        {faqs.length > 0 ? (
          <Accordion
            type="single"
            collapsible
            className="flex flex-col rounded-dialog bg-surface-default px-4"
          >
            {faqs.map((faq) => (
              <AccordionItem
                key={faq.question}
                value={faq.question}
                className="border-b border-line-subtle last:border-b-0"
              >
                <AccordionTrigger className="type-body">{faq.question}</AccordionTrigger>
                <AccordionContent>
                  <p className="pb-4 type-body-sm text-fg-secondary">{faq.answer}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-dialog bg-surface-default py-8 text-center">
            <SearchIcon aria-hidden className="size-icon-md text-fg-muted" />
            <p className="type-body-sm font-medium">No answers match</p>
            <p className="type-caption text-fg-muted">Try other words, or talk to us below.</p>
          </div>
        )}
      </section>

      <section
        aria-labelledby="scam"
        className="flex flex-col gap-3 rounded-dialog bg-error-bg-subtle p-4 ring-1 ring-error-border ring-inset"
      >
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-pill bg-error-solid text-error-on-solid">
            <ShieldAlertIcon aria-hidden className="size-icon-sm" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 id="scam" className="type-body font-semibold text-error-text">
              Think you&apos;re being scammed?
            </h2>
            <p className="type-body-sm text-fg-secondary">
              Kash will never ask for your PIN, recovery phrase or a code. Stop, don&apos;t pay, and
              tell us now.
            </p>
          </div>
        </div>
        <Button variant="destructive" size="lg" className="w-full" asChild>
          <Link href="/help/chat/?about=scam">
            <ShieldAlertIcon aria-hidden />
            Report a scam
          </Link>
        </Button>
      </section>

      <Link
        href="/help/vivid/"
        className="press flex items-center gap-3 rounded-dialog bg-surface-default px-4 py-4 transition-[background-color,scale] hover:bg-surface-hover"
      >
        <span className="grid size-10 place-items-center rounded-pill bg-brand-solid text-brand-on-solid">
          <SparklesIcon aria-hidden className="size-icon-sm" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="type-body font-medium">Ask Vivid</span>
          <span className="type-caption text-fg-muted">Instant answers about Kash</span>
        </span>
        <ChevronRightIcon aria-hidden className="size-glyph-sm text-fg-muted" />
      </Link>

      <section aria-labelledby="contact" className="flex flex-col gap-2">
        <h2 id="contact" className="px-1 type-label text-fg-secondary">
          Talk to a person
        </h2>
        <ul className="flex flex-col rounded-dialog bg-surface-default p-1">
          {CONTACT.map(({ label, detail, icon: Icon, href }) => (
            <li key={label}>
              <Link
                href={href}
                className="press flex w-full cursor-pointer items-center gap-3 rounded-card px-3 py-3 text-left transition-[background-color,scale] hover:bg-surface-hover"
              >
                <span className="grid size-10 place-items-center rounded-pill bg-surface-elevated">
                  <Icon aria-hidden className="size-icon-sm" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="type-body font-medium">{label}</span>
                  <span className="type-caption text-fg-muted">{detail}</span>
                </span>
                <ChevronRightIcon aria-hidden className="size-glyph-sm text-fg-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </FlowScreen>
  );
}
