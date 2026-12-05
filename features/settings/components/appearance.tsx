"use client";

import { useTheme } from "next-themes";
import { useIsClient } from "@/hooks/use-is-client";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "system", label: "Automatic" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

export function Appearance() {
  const { theme, setTheme } = useTheme();
  const isClient = useIsClient();
  const current = isClient ? (theme ?? "system") : null;

  return (
    <li className="flex flex-col gap-3 px-3 py-3">
      <span className="flex flex-col gap-0.5">
        <span className="type-body font-medium">Appearance</span>
        <span className="type-caption text-fg-muted">Automatic follows your phone</span>
      </span>
      <div
        role="group"
        aria-label="Appearance"
        className="grid grid-cols-3 gap-1 rounded-pill bg-surface-hover p-1"
      >
        {OPTIONS.map((option) => {
          const isChosen = option.value === current;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isChosen}
              disabled={!isClient}
              onClick={() => setTheme(option.value)}
              className={cn(
                "press h-9 cursor-pointer rounded-pill type-label transition-[background-color,color,scale]",
                isChosen ? "bg-surface-elevated text-fg" : "text-fg-muted hover:text-fg"
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </li>
  );
}
