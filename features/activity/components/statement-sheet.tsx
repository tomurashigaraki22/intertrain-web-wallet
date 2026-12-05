"use client";

import {
  CheckIcon,
  DownloadIcon,
  FileTextIcon,
  FileSpreadsheetIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { pdfFromCanvases, shareFile } from "@/lib/pdf";
import { cn } from "@/lib/utils";
import type { Activity } from "../api/schema";
import { NO_FILTERS, filterActivity, type Filters } from "./filters";
import { drawStatement, statementCsv } from "./statement";

type Range = "month" | "last-month" | "3-months" | "shown";
type Format = "pdf" | "csv";

const monthName = new Intl.DateTimeFormat("en-NG", { month: "long", year: "numeric" });

function rangeFor(range: Range, now = new Date()): { label: string; filters: Filters } {
  if (range === "month") {
    return { label: monthName.format(now), filters: { ...NO_FILTERS, period: "month" } };
  }
  if (range === "last-month") {
    const last = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return { label: monthName.format(last), filters: { ...NO_FILTERS, period: "last-month" } };
  }
  const from = new Date(now.getFullYear(), now.getMonth() - 2, 1);
  const iso = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return {
    label: `${monthName.format(from)} to ${monthName.format(now)}`,
    filters: { ...NO_FILTERS, period: "custom", from: iso(from), to: iso(now) },
  };
}

function Choice({
  isOn,
  onClick,
  title,
  detail,
  icon: Icon,
}: {
  isOn: boolean;
  onClick: () => void;
  title: string;
  detail: string;
  icon?: WorldStreetIcon;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isOn}
      onClick={onClick}
      className={cn(
        "press flex w-full cursor-pointer items-center gap-3 rounded-card px-3 py-3 text-left transition-[background-color,scale,box-shadow]",
        isOn
          ? "bg-brand-bg-subtle ring-1 ring-brand-border ring-inset"
          : "bg-surface-default hover:bg-surface-hover"
      )}
    >
      {Icon && (
        <span className="grid size-10 shrink-0 place-items-center rounded-control bg-surface-elevated text-fg">
          <Icon aria-hidden className="size-icon-sm" />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="type-body font-medium">{title}</span>
        <span className="type-caption text-fg-muted">{detail}</span>
      </span>
      <span
        className={cn(
          "grid size-5 shrink-0 place-items-center rounded-pill ring-1 ring-inset",
          isOn ? "bg-brand-solid text-brand-on-solid ring-brand-solid" : "ring-line"
        )}
      >
        {isOn && <CheckIcon aria-hidden className="size-3" />}
      </span>
    </button>
  );
}

// a bank-style statement as a PDF, or the raw rows as a spreadsheet
export function StatementSheet({
  isOpen,
  onOpenChange,
  items,
  shown,
  shownLabel,
  holder,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  items: Activity[];
  shown: Activity[];
  shownLabel: string;
  holder: { name: string; username: string };
}) {
  const [range, setRange] = useState<Range>("month");
  const [format, setFormat] = useState<Format>("pdf");
  const [isMaking, setIsMaking] = useState(false);

  const pick = () => {
    if (range === "shown") return { label: shownLabel, rows: shown };
    const { label, filters } = rangeFor(range);
    return { label, rows: filterActivity(items, filters, "") };
  };
  const { label, rows } = pick();

  const download = async () => {
    setIsMaking(true);
    try {
      const stamp = new Date().toISOString().slice(0, 10);
      const blob =
        format === "pdf"
          ? await pdfFromCanvases(drawStatement(rows, { ...holder, period: label }), 595)
          : new Blob(["﻿" + statementCsv(rows)], { type: "text/csv" });
      const name = `kash-statement-${stamp}.${format}`;
      const outcome = await shareFile(blob, name, "Kash statement");
      if (outcome !== "cancelled") {
        toast.success(format === "pdf" ? "Statement ready" : "Spreadsheet ready", {
          description: `${rows.length} ${rows.length === 1 ? "transaction" : "transactions"}, ${label}.`,
          icon: format === "pdf" ? FileTextIcon : FileSpreadsheetIcon,
        });
        onOpenChange(false);
      }
    } catch (reason) {
      toast.error("Couldn't make the statement", {
        description: reason instanceof Error ? reason.message : "Try again in a moment.",
      });
    } finally {
      setIsMaking(false);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        <SheetHeader className="p-0 text-left">
          <SheetTitle className="type-heading-3">Download a statement</SheetTitle>
          <SheetDescription className="type-body-sm text-fg-muted">
            For your records, your accountant, or a visa or loan application.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 flex flex-col gap-6">
          <fieldset className="flex flex-col gap-2" role="radiogroup">
            <legend className="mb-2 type-label text-fg-muted">Period</legend>
            <Choice
              isOn={range === "month"}
              onClick={() => setRange("month")}
              title="This month"
              detail={rangeFor("month").label}
            />
            <Choice
              isOn={range === "last-month"}
              onClick={() => setRange("last-month")}
              title="Last month"
              detail={rangeFor("last-month").label}
            />
            <Choice
              isOn={range === "3-months"}
              onClick={() => setRange("3-months")}
              title="Last 3 months"
              detail={rangeFor("3-months").label}
            />
            <Choice
              isOn={range === "shown"}
              onClick={() => setRange("shown")}
              title="What's on screen now"
              detail={`${shownLabel}, with your filters`}
            />
          </fieldset>

          <fieldset className="flex flex-col gap-2" role="radiogroup">
            <legend className="mb-2 type-label text-fg-muted">Format</legend>
            <Choice
              isOn={format === "pdf"}
              onClick={() => setFormat("pdf")}
              icon={FileTextIcon}
              title="PDF statement"
              detail="Signed off with your name, ready to print or send"
            />
            <Choice
              isOn={format === "csv"}
              onClick={() => setFormat("csv")}
              icon={FileSpreadsheetIcon}
              title="Spreadsheet (CSV)"
              detail="Opens in Excel, Numbers or Google Sheets"
            />
          </fieldset>

          <Button
            size="xl"
            className="w-full"
            isLoading={isMaking}
            iconStart={<DownloadIcon aria-hidden />}
            onClick={() => void download()}
          >
            {isMaking
              ? "Preparing…"
              : `Download ${rows.length} ${rows.length === 1 ? "transaction" : "transactions"}`}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
