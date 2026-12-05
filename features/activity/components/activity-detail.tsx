"use client";

import { CopyIcon, FileTextIcon, FlagIcon, SearchIcon, ShareIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { exportReceipt } from "@/components/patterns/receipt-file";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PartyMark } from "@/components/ui/party-mark";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { formatMoney } from "@/lib/money";
import type { TransactionStatus } from "@/lib/transaction-states";
import { cn } from "@/lib/utils";
import type { Activity } from "../api/schema";
import { useActivityItem } from "../hooks/use-activity";
import { amountParts, amountUnit, didMove } from "./amount";
import { ReportSheet } from "./report-sheet";

const STATUS: Record<Activity["status"], TransactionStatus> = {
  success: "completed",
  pending: "pending",
  failed: "failed",
  canceled: "canceled",
};

const STEP_END: Record<Activity["status"], string> = {
  success: "Completed",
  pending: "Completed",
  failed: "Failed",
  canceled: "Canceled",
};

const when = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Lagos",
});

function referenceFor(item: Activity) {
  return `KSH${item.id.replace(/\D/g, "").slice(-10).padStart(10, "0")}`;
}

function copy(label: string, value: string) {
  navigator.clipboard
    .writeText(value)
    .then(() => toast.success(`${label} copied`, { icon: CopyIcon }))
    .catch(() => toast.error("Couldn't copy. Press and hold to select it instead."));
}

export function ActivityDetail({ id, onBack }: { id: string | null; onBack: () => void }) {
  const item = useActivityItem(id);

  if (item.isPending) {
    return (
      <FlowScreen onBack={onBack} title="Transaction">
        <div role="status" className="flex flex-col items-center gap-3">
          <span className="sr-only">Loading the transaction</span>
          <Skeleton className="size-16 rounded-pill" />
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-10 w-48" />
        </div>
        <Skeleton className="h-48 rounded-dialog" />
      </FlowScreen>
    );
  }
  if (item.isError || !item.data) {
    return (
      <FlowScreen onBack={onBack} title="Transaction">
        <div role="alert" className="flex flex-col items-center gap-3 py-10 text-center">
          <span className="grid size-14 place-items-center rounded-pill bg-surface-default text-fg-muted">
            <SearchIcon aria-hidden className="size-icon-md" />
          </span>
          <p className="type-body font-medium">
            {item.isError ? "We couldn't load this transaction" : "We can't find this transaction"}
          </p>
          <p className="max-w-xs type-body-sm text-fg-muted">
            {item.isError ? item.error.message : "It may have been removed. Check Activity."}
          </p>
          {item.isError && (
            <Button variant="secondary" onClick={() => void item.refetch()}>
              Try again
            </Button>
          )}
        </div>
      </FlowScreen>
    );
  }
  return <Detail item={item.data} onBack={onBack} />;
}

function Detail({ item, onBack }: { item: Activity; onBack: () => void }) {
  const [isReporting, setIsReporting] = useState(false);
  const reference = referenceFor(item);
  const sign = item.direction === "in" ? "+" : item.direction === "out" ? "−" : "";
  const parts = amountParts(item);
  const unit = amountUnit(item);
  const amount = `${parts.whole}${parts.fraction}${unit ? ` ${unit}` : ""}`;
  const rows: [string, string][] = [
    ...(item.kash !== undefined && !item.receipt?.some(([label]) => label === "Naira")
      ? [["In naira", formatMoney("NGN", item.kobo)] as [string, string]]
      : []),
    ...(item.receipt ?? []),
    ["Date", when.format(new Date(item.at))],
  ];

  const [making, setMaking] = useState<"png" | "pdf" | null>(null);

  // the same ticket as the one shown right after paying, so any past payment can be re-sent
  const save = async (format: "png" | "pdf") => {
    setMaking(format);
    try {
      const outcome = await exportReceipt(
        {
          title: item.title,
          detail: item.detail,
          amount: `${sign}${amount}`,
          status: item.status,
          rows,
          highlights: [],
          reference,
        },
        format
      );
      if (outcome === "downloaded") {
        toast.success(format === "png" ? "Receipt image saved" : "Receipt PDF saved");
      }
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Couldn't make the receipt.");
    } finally {
      setMaking(null);
    }
  };

  return (
    <FlowScreen
      onBack={onBack}
      title="Transaction"
      footer={
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              size="lg"
              isLoading={making === "png"}
              iconStart={<ShareIcon aria-hidden />}
              onClick={() => void save("png")}
            >
              Share image
            </Button>
            <Button
              variant="secondary"
              size="lg"
              isLoading={making === "pdf"}
              iconStart={<FileTextIcon aria-hidden />}
              onClick={() => void save("pdf")}
            >
              Save PDF
            </Button>
          </div>
          <Button
            variant="ghost"
            size="lg"
            className="w-full text-fg-secondary"
            iconStart={<FlagIcon aria-hidden />}
            onClick={() => setIsReporting(true)}
          >
            Report a problem
          </Button>
        </div>
      }
    >
      <div className="flex flex-col items-center gap-3 rounded-dialog bg-surface-default px-5 pt-6 pb-5 text-center">
        <PartyMark party={item.counterparty} className="size-16" />
        <div className="flex flex-col gap-0.5">
          <p className="type-body font-medium">{item.title}</p>
          {item.detail && <p className="type-caption text-fg-muted">{item.detail}</p>}
        </div>
        <p
          className={cn(
            "font-sans text-40 font-light tracking-tighter tabular-nums",
            item.direction === "in" && "text-gain-text",
            !didMove(item) && "text-fg-muted line-through"
          )}
        >
          {sign}
          {amount}
        </p>
        <Badge status={STATUS[item.status]} size="sm" />
      </div>

      <Timeline item={item} />

      <dl className="flex flex-col rounded-dialog bg-surface-default px-4 py-1">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-start justify-between gap-4 border-b border-line-subtle py-3.5 last:border-b-0"
          >
            <dt className="type-body-sm text-fg-muted">{label}</dt>
            <dd className="text-right type-body-sm font-medium tabular-nums">{value}</dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-4 py-3.5">
          <dt className="type-body-sm text-fg-muted">Reference</dt>
          <dd>
            <button
              type="button"
              onClick={() => copy("Reference", reference)}
              className="press flex cursor-pointer items-center gap-1.5 font-mono type-body-sm font-medium transition-[scale]"
            >
              {reference}
              <CopyIcon aria-hidden className="size-glyph-xs text-fg-muted" />
              <span className="sr-only">Copy reference</span>
            </button>
          </dd>
        </div>
      </dl>

      <ReportSheet
        isOpen={isReporting}
        onOpenChange={setIsReporting}
        reference={reference}
        title={item.title}
      />
    </FlowScreen>
  );
}

// three steps every payment goes through; the last one says how it ended
function Timeline({ item }: { item: Activity }) {
  const at = new Date(item.at);
  const isP2p = item.kind === "p2p";
  const steps = [
    { label: "Started", detail: when.format(at), state: "done" as const },
    {
      label: isP2p ? "In escrow" : "Processing",
      detail: isP2p
        ? item.status === "pending"
          ? "Waiting for the buyer to pay you"
          : "Kash held safely while the trade ran"
        : item.status === "pending"
          ? "Waiting for the provider"
          : "Sent to the provider",
      state: item.status === "pending" ? ("current" as const) : ("done" as const),
    },
    {
      label: STEP_END[item.status],
      detail:
        item.status === "failed"
          ? "Nothing left your balance"
          : item.status === "canceled"
            ? isP2p
              ? "Your Kash came back from escrow"
              : "Nothing left your balance"
            : item.status === "pending"
              ? isP2p
                ? "You release the Kash once the naira lands"
                : "Most finish within 10 minutes"
              : isP2p
                ? "Kash released, trade done"
                : "Delivered",
      state: !didMove(item)
        ? ("failed" as const)
        : item.status === "pending"
          ? ("next" as const)
          : ("done" as const),
    },
  ];

  return (
    <ol aria-label="Progress" className="flex flex-col rounded-dialog bg-surface-default px-4 py-4">
      {steps.map((step, index) => (
        <li key={step.label} className="relative flex gap-3 pb-4 last:pb-0">
          {index < steps.length - 1 && (
            <span
              aria-hidden
              className={cn(
                "absolute top-5 bottom-0 left-2.5 w-0.5 -translate-x-1/2 rounded-pill",
                steps[index + 1]?.state === "next" ? "bg-line" : "bg-success-solid"
              )}
            />
          )}
          <span
            aria-hidden
            className={cn(
              "relative z-1 mt-0.5 grid size-5 shrink-0 place-items-center rounded-pill",
              step.state === "done" && "bg-success-solid",
              step.state === "current" && "bg-warning-solid motion-safe:animate-pulse",
              step.state === "failed" && "bg-error-solid",
              step.state === "next" && "bg-surface-strong"
            )}
          >
            <span className="size-1.5 rounded-pill bg-canvas" />
          </span>
          <span className="flex flex-col gap-0.5">
            <span
              className={cn("type-body-sm font-medium", step.state === "next" && "text-fg-muted")}
            >
              {step.label}
            </span>
            <span className="type-caption text-fg-muted">{step.detail}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
