"use client";

import { CheckIcon } from "@worldstreet/icons";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { LANGUAGES, useSupportLanguage } from "../hooks/use-support-language";
import { SettingsSheet } from "./settings-sheet";

// the language support chats and messages use; the screens themselves are in English
export function LanguageSheet({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  const { language, setLanguage } = useSupportLanguage();

  return (
    <SettingsSheet
      title="Language"
      description="Support chats and messages reach you in this language. Screens and receipts stay in English."
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      <div role="radiogroup" aria-label="Language" className="flex flex-col gap-2">
        {LANGUAGES.map((option) => {
          const isOn = option.id === language;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isOn}
              onClick={() => {
                setLanguage(option.id);
                toast.success(`${option.native} it is`, {
                  description: "Support will greet you in it from your next chat.",
                });
                onOpenChange(false);
              }}
              className={cn(
                "press flex w-full cursor-pointer items-center gap-3 rounded-card px-4 py-3 text-left transition-[background-color,scale,box-shadow]",
                isOn
                  ? "bg-brand-bg-subtle ring-1 ring-brand-border ring-inset"
                  : "bg-surface-default hover:bg-surface-hover"
              )}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="type-body font-medium">{option.native}</span>
                {option.native !== option.name && (
                  <span className="type-caption text-fg-muted">{option.name}</span>
                )}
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
        })}
      </div>
    </SettingsSheet>
  );
}
