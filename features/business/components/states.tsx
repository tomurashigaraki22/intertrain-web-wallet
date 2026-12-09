"use client";

import { RefreshCwIcon } from "@worldstreet/icons";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function Loading({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-3" role="status">
      <Skeleton className="h-24 w-full rounded-dialog" />
      <Skeleton className="h-16 w-full rounded-dialog" />
      <Skeleton className="h-16 w-full rounded-dialog" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function Failed({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 pt-10 text-center">
      <p className="type-heading-4">{title}</p>
      <p className="max-w-xs type-body-sm text-fg-muted">{message}</p>
      <Button variant="secondary" iconStart={<RefreshCwIcon aria-hidden />} onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
