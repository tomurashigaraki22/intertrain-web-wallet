"use client";

import {
  CheckIcon,
  ClockIcon,
  CopyIcon,
  RefreshCwIcon,
  FileTextIcon,
  ShareIcon,
  XIcon,
} from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { KashMark } from "@/components/ui/kash-mark";
import { PartyMark } from "@/components/ui/party-mark";
import { toast } from "@/components/ui/toast";
import { ease } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";
import type { PaymentRequest, PaymentResult, Quote } from "../api/schema";
import { formatAmount } from "./format";
import { drawReceipt, receiptPdf, receiptPng, shareFile } from "./receipt-file";

const when = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const DONE: Record<string, string> = {
  Pay: "Payment successful",
  Send: "Money sent",
  Fund: "Card funded",
  "Cash out": "Cashed out to Spendable",
};

const HEADLINE = {
  success: "Payment successful",
  pending: "On its way",
  failed: "Payment didn't go through",
} as const;

function copy(label: string, value: string) {
  navigator.clipboard
    .writeText(value)
    .then(() => toast.success(`${label} copied`))
    .catch(() => toast.error("Couldn't copy. Press and hold to select it instead."));
}

// the Kash ticket: guilloche top with the amount, a tear line, then everything worth keeping
export function Receipt({
  request,
  quote,
  result,
  verb,
  onDone,
  onRetry,
}: {
  request: PaymentRequest;
  quote: Quote | null;
  result: PaymentResult;
  verb: string;
  onDone: () => void;
  onRetry: () => void;
}) {
  const reduced = useReducedMotion() ?? false;
  const isFailed = result.status === "failed";
  const total = quote ? quote.total : request.amount.value;
  const amount = formatAmount(request.amount.unit, request.amount.value);
  const rows: [string, string][] = [
    ...request.rows,
    ...(quote && quote.fee > 0n
      ? [["Fee", formatAmount(request.amount.unit, quote.fee)] as [string, string]]
      : []),
    ["Date", when.format(new Date(result.at))],
  ];

  const [making, setMaking] = useState<"png" | "pdf" | null>(null);

  // draws the ticket, then hands the file to the share sheet or downloads it
  const exportReceipt = async (format: "png" | "pdf") => {
    setMaking(format);
    try {
      const canvas = drawReceipt({
        title: request.title,
        detail: request.detail,
        amount: formatAmount(request.amount.unit, total),
        status: result.status,
        rows,
        highlights: result.extra,
        reference: result.reference,
      });
      const blob = format === "png" ? await receiptPng(canvas) : await receiptPdf(canvas);
      const outcome = await shareFile(
        blob,
        `kash-receipt-${result.reference}.${format}`,
        "Kash receipt"
      );
      if (outcome === "downloaded")
        toast.success(format === "png" ? "Receipt image saved" : "Receipt PDF saved");
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Couldn't make the receipt.");
    } finally {
      setMaking(null);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-phone flex-col bg-canvas px-6 pt-[max(env(safe-area-inset-top),2rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)] text-fg">
      <div className="flex flex-col items-center gap-3 pt-4 pb-6 text-center">
        <motion.span
          initial={reduced ? false : { scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", visualDuration: 0.45, bounce: 0.45 }}
          className={cn(
            "grid size-16 place-items-center rounded-pill",
            isFailed
              ? "bg-error-bg-subtle text-error-text"
              : result.status === "pending"
                ? "bg-warning-bg-subtle text-warning-text"
                : "bg-success-solid text-success-on-solid"
          )}
        >
          {isFailed ? (
            <XIcon aria-hidden className="size-icon-md" />
          ) : result.status === "pending" ? (
            <ClockIcon aria-hidden className="size-icon-md" />
          ) : (
            <CheckIcon aria-hidden className="size-icon-md" />
          )}
        </motion.span>
        <h1 className="type-heading-2" role="status">
          {result.status === "success" ? (DONE[verb] ?? HEADLINE.success) : HEADLINE[result.status]}
        </h1>
        {result.message && <p className="max-w-xs type-body-sm text-fg-muted">{result.message}</p>}
      </div>

      <motion.article
        aria-label="Receipt"
        initial={reduced ? false : { y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: ease.standard, delay: 0.1 }}
        className="relative overflow-hidden rounded-dialog bg-surface-default"
      >
        <div className="hero-surface relative flex flex-col gap-4 px-5 pt-5 pb-7 text-hero-fg">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 type-label-sm text-hero-muted">
              <KashMark className="size-4 text-brand-solid" />
              Kash receipt
            </span>
            <Badge
              status={isFailed ? "failed" : result.status === "pending" ? "pending" : "completed"}
              size="xs"
              variant="filled"
            />
          </div>
          <div className="flex items-center gap-3">
            <PartyMark party={request.party} className="size-12 ring-2 ring-hero-fg/20" />
            <div className="flex min-w-0 flex-col">
              <span className="truncate type-body font-medium">{request.title}</span>
              {request.detail && (
                <span className="truncate type-caption text-hero-muted">{request.detail}</span>
              )}
            </div>
          </div>
          <p
            className={cn(
              "font-sans text-40 font-light tracking-tighter tabular-nums",
              isFailed && "text-hero-muted line-through"
            )}
          >
            {amount}
          </p>
        </div>

        <div aria-hidden className="relative h-0">
          <span className="absolute top-0 -left-3 size-6 -translate-y-1/2 rounded-pill bg-canvas" />
          <span className="absolute top-0 -right-3 size-6 -translate-y-1/2 rounded-pill bg-canvas" />
          <span className="absolute inset-x-5 top-0 border-t-2 border-dashed border-line" />
        </div>

        <dl className="flex flex-col px-5 pt-3 pb-4">
          {result.extra.map(([label, value]) => (
            <div
              key={label}
              className="mb-2 flex flex-col gap-1 rounded-card bg-brand-bg-subtle p-3"
            >
              <dt className="type-caption text-brand-text">{label}</dt>
              <dd className="flex items-center justify-between gap-2">
                <span className="font-mono type-body font-semibold tracking-wide">{value}</span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Copy ${label.toLowerCase()}`}
                  onClick={() => copy(label, value)}
                >
                  <CopyIcon aria-hidden />
                </Button>
              </dd>
            </div>
          ))}
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-4 py-2">
              <dt className="type-body-sm text-fg-muted">{label}</dt>
              <dd className="text-right type-body-sm font-medium tabular-nums">{value}</dd>
            </div>
          ))}
          <div className="flex items-center justify-between gap-4 py-2">
            <dt className="type-body-sm text-fg-muted">Reference</dt>
            <dd>
              <button
                type="button"
                onClick={() => copy("Reference", result.reference)}
                className="press flex cursor-pointer items-center gap-1.5 font-mono type-body-sm font-medium transition-[scale]"
              >
                {result.reference}
                <CopyIcon aria-hidden className="size-glyph-xs text-fg-muted" />
                <span className="sr-only">Copy reference</span>
              </button>
            </dd>
          </div>
        </dl>
      </motion.article>

      <div className="mt-auto flex flex-col gap-2 pt-8">
        {isFailed ? (
          <>
            <Button
              size="xl"
              className="w-full"
              iconStart={<RefreshCwIcon aria-hidden />}
              onClick={onRetry}
            >
              Try again
            </Button>
            <Button variant="ghost" size="lg" className="w-full" onClick={onDone}>
              Close
            </Button>
          </>
        ) : (
          <>
            <Button size="xl" className="w-full" onClick={onDone}>
              Done
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                size="lg"
                isLoading={making === "png"}
                iconStart={<ShareIcon aria-hidden />}
                onClick={() => void exportReceipt("png")}
              >
                Share image
              </Button>
              <Button
                variant="secondary"
                size="lg"
                isLoading={making === "pdf"}
                iconStart={<FileTextIcon aria-hidden />}
                onClick={() => void exportReceipt("pdf")}
              >
                Save PDF
              </Button>
            </div>
            <Button variant="ghost" size="lg" className="w-full text-fg-secondary" asChild>
              <Link href="/activity/">View in Activity</Link>
            </Button>
          </>
        )}
      </div>
    </main>
  );
}
