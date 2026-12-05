import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-control-md w-full min-w-0 rounded-control bg-surface-hover px-control-x type-body text-fg transition-colors placeholder:text-fg-muted disabled:cursor-not-allowed disabled:text-fg-disabled aria-invalid:animate-shake aria-invalid:bg-error-bg-subtle aria-invalid:rounded-b-none aria-invalid:border-b-2 aria-invalid:border-error-default motion-reduce:transition-none md:type-body-sm",
        "file:mr-3 file:inline-flex file:h-full file:border-0 file:bg-transparent file:type-label file:text-fg",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
