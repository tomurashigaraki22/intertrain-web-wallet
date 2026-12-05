"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// a row with an on/off switch; the whole row toggles it
export function SettingSwitch({
  icon,
  title,
  detail,
  isOn,
  isBusy,
  onChange,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  isOn: boolean;
  isBusy?: boolean;
  onChange: (isOn: boolean) => void;
}) {
  return (
    <li>
      <button
        type="button"
        role="switch"
        aria-checked={isOn}
        aria-busy={isBusy || undefined}
        disabled={isBusy}
        onClick={() => onChange(!isOn)}
        className="flex w-full cursor-pointer items-center gap-3 rounded-card px-3 py-3 text-left transition-[background-color] hover:bg-surface-hover disabled:cursor-progress"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-control bg-surface-elevated text-fg">
          {icon}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="type-body font-medium">{title}</span>
          <span className="type-caption text-fg-muted">{detail}</span>
        </span>
        <span
          aria-hidden
          className={cn(
            "relative h-7 w-12 shrink-0 rounded-pill transition-colors duration-fast",
            isOn ? "bg-success-solid" : "bg-surface-strong"
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 left-0.5 size-6 rounded-pill bg-surface-elevated shadow-raised transition-transform duration-fast motion-reduce:transition-none",
              isOn && "translate-x-5"
            )}
          />
        </span>
      </button>
    </li>
  );
}
