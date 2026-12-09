"use client";

import { ActivityIcon } from "@worldstreet/icons";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useHiddenBalances } from "@/hooks/use-hidden-balances";
import { useActivity } from "../hooks/use-activity";
import { ActivityList } from "./activity-list";
import type { ShownIn } from "./amount";

const PREVIEW_COUNT = 3;

function ActivityLoading({ rows }: { rows: number }) {
  return (
    <div role="status" className="flex flex-col gap-stack-sm py-stack-xs">
      <span className="sr-only">Loading your activity</span>
      {Array.from({ length: rows }, (_, row) => (
        <span key={row} className="flex items-center gap-stack-sm">
          <Skeleton className="size-control-lg rounded-pill" />
          <span className="flex flex-1 flex-col gap-1">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </span>
          <Skeleton className="h-4 w-16" />
        </span>
      ))}
    </div>
  );
}

function ActivityEmpty() {
  return (
    <div className="flex flex-col items-center gap-stack-xs py-stack-lg text-center">
      <ActivityIcon aria-hidden className="size-icon-xl text-fg-muted" />
      <p className="type-body">No transactions yet</p>
      <p className="type-body-sm text-fg-muted">Money you add, send and spend shows up here.</p>
    </div>
  );
}

function ActivityError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-stack-xs py-stack-sm">
      <p className="type-body">We couldn&apos;t load your activity.</p>
      <p className="type-body-sm text-fg-muted">{message}</p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

export function ActivitySection({
  isPreview = false,
  shownIn = null,
}: {
  isPreview?: boolean;
  shownIn?: ShownIn;
}) {
  const { data, status, error, refetch } = useActivity();
  const { isHidden } = useHiddenBalances();
  const items = data && isPreview ? data.slice(0, PREVIEW_COUNT) : data;

  return (
    <section aria-labelledby="activity" className="flex flex-col gap-3 px-gutter md:px-0">
      <div className="flex items-baseline justify-between">
        <h2 id="activity" className={isPreview ? "type-heading-4" : "sr-only"}>
          {isPreview ? "Activity" : "All activity"}
        </h2>
        {isPreview && status === "success" && data.length > 0 && (
          <Link href="/activity/" className="type-label-sm text-fg-muted hover:text-fg">
            See all
          </Link>
        )}
      </div>
      {status === "pending" && <ActivityLoading rows={isPreview ? PREVIEW_COUNT : 6} />}
      {status === "error" && (
        <ActivityError message={error.message} onRetry={() => void refetch()} />
      )}
      {status === "success" &&
        (items && items.length > 0 ? (
          <ActivityList
            items={items}
            isHidden={isHidden}
            isGrouped={!isPreview}
            shownIn={shownIn}
          />
        ) : (
          <ActivityEmpty />
        ))}
    </section>
  );
}
