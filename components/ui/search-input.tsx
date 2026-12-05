"use client";

import * as React from "react";
import { SearchIcon, XIcon } from "@worldstreet/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SearchInputProps = Omit<React.ComponentProps<"input">, "type" | "size" | "value" | "defaultValue"> & {
  size?: "default" | "lg";
  value?: string;
  defaultValue?: string;
  // shows a submit button inside the field; leave it out for search that filters as you type
  submitLabel?: string;
  // the submit button is a magnifier at the end of the field, named by submitLabel
  iconSubmit?: boolean;
  wrapperClassName?: string;
};

function SearchInput({
  className,
  wrapperClassName,
  size = "default",
  value,
  defaultValue = "",
  submitLabel,
  iconSubmit = false,
  onChange,
  disabled,
  ...props
}: SearchInputProps) {
  const [typed, setTyped] = React.useState(defaultValue);
  const current = value ?? typed;

  // goes through the native setter so a controlled parent hears the change too
  const clear = (event: React.MouseEvent<HTMLButtonElement>) => {
    const input = event.currentTarget.closest("[data-slot=search-input-root]")?.querySelector("input");
    if (!input) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, "");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
  };

  return (
    <div data-slot="search-input-root" className={cn("relative w-full", wrapperClassName)}>
      {!iconSubmit && (
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-4 z-1 size-icon-sm -translate-y-1/2 text-fg-muted"
        />
      )}
      <input
        type="search"
        data-slot="search-input"
        value={current}
        disabled={disabled}
        onChange={(event) => {
          setTyped(event.target.value);
          onChange?.(event);
        }}
        className={cn(
          "w-full min-w-0 rounded-pill bg-surface-hover type-body text-fg transition-colors placeholder:text-fg-muted disabled:cursor-not-allowed disabled:text-fg-disabled motion-reduce:transition-none md:type-body-sm [&::-webkit-search-cancel-button]:appearance-none",
          size === "lg" ? "h-control-lg" : "h-control-md",
          iconSubmit ? "pr-24 pl-5" : cn("pl-12",submitLabel ? "pr-40" : "pr-12"),
          className,
        )}
        {...props}
      />
      <div className="absolute inset-y-1 right-1 flex items-center gap-1">
        {current && !disabled && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Clear search"
            onClick={clear}
            className="rounded-pill text-fg-muted hover:bg-surface-strong hover:text-fg"
          >
            <XIcon />
          </Button>
        )}
        {iconSubmit ? (
          <Button
            type="submit"
            variant="ghost"
            size="icon"
            disabled={disabled}
            aria-label={submitLabel ?? "Search"}
            className="rounded-pill hover:bg-surface-strong"
          >
            <SearchIcon />
          </Button>
        ) : (
          submitLabel && (
            <Button type="submit" size="sm" disabled={disabled} className="h-full rounded-pill">
              {submitLabel}
            </Button>
          )
        )}
      </div>
    </div>
  );
}

export { SearchInput, type SearchInputProps };
