"use client";

import { CheckIcon } from "@worldstreet/icons";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

// a deliberate pause before a step that can't be undone: read the checks, tick, then confirm
export function ConfirmSheet({
  isOpen,
  onOpenChange,
  title,
  description,
  checks,
  statement,
  action,
  icon,
  variant = "default",
  isLoading,
  onConfirm,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
  description: string;
  checks: string[];
  statement: string;
  action: string;
  icon: ReactNode;
  variant?: "default" | "destructive";
  isLoading: boolean;
  onConfirm: () => void;
}) {
  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        {isOpen && (
          <Body
            title={title}
            description={description}
            checks={checks}
            statement={statement}
            action={action}
            icon={icon}
            variant={variant}
            isLoading={isLoading}
            onConfirm={onConfirm}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function Body({
  title,
  description,
  checks,
  statement,
  action,
  icon,
  variant,
  isLoading,
  onConfirm,
}: {
  title: string;
  description: string;
  checks: string[];
  statement: string;
  action: string;
  icon: ReactNode;
  variant: "default" | "destructive";
  isLoading: boolean;
  onConfirm: () => void;
}) {
  const [isSure, setIsSure] = useState(false);
  return (
    <>
      <SheetHeader className="p-0 text-left">
        <SheetTitle className="type-heading-3">{title}</SheetTitle>
        <SheetDescription className="type-body-sm text-fg-muted">{description}</SheetDescription>
      </SheetHeader>
      <ul className="mt-5 flex flex-col gap-3 rounded-dialog bg-surface-default p-4">
        {checks.map((check) => (
          <li key={check} className="flex items-start gap-3 type-body-sm text-fg-secondary">
            <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-pill bg-surface-hover text-fg">
              <CheckIcon aria-hidden className="size-3" />
            </span>
            {check}
          </li>
        ))}
      </ul>
      <button
        type="button"
        role="checkbox"
        aria-checked={isSure}
        onClick={() => setIsSure((value) => !value)}
        className="press mt-4 flex w-full cursor-pointer items-start gap-3 rounded-card p-3 text-left transition-[background-color,scale] hover:bg-surface-hover"
      >
        <span
          className={cn(
            "mt-0.5 grid size-5 shrink-0 place-items-center rounded-control ring-1 ring-inset transition-colors",
            isSure ? "bg-brand-solid text-brand-on-solid ring-brand-solid" : "ring-line-control"
          )}
        >
          {isSure && <CheckIcon aria-hidden className="size-3.5" />}
        </span>
        <span className="type-body-sm font-medium">{statement}</span>
      </button>
      <Button
        size="xl"
        variant={variant}
        className="mt-5 w-full"
        disabled={!isSure}
        isLoading={isLoading}
        iconStart={icon}
        onClick={onConfirm}
      >
        {action}
      </Button>
    </>
  );
}
