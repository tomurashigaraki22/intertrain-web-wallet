"use client";

import { RefreshCwIcon } from "@worldstreet/icons";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCard } from "../hooks/use-card";
import { CardHome } from "./card-home";
import { GetCard } from "./get-card";

export function CardsTab() {
  const card = useCard();

  if (card.isPending) {
    return (
      <div className="flex flex-col gap-6 px-gutter pt-2 md:px-0" role="status">
        <Skeleton className="mx-auto aspect-[1.586] w-full max-w-80 rounded-card" />
        <Skeleton className="h-12 w-40" />
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="mx-auto size-13 rounded-pill" />
          ))}
        </div>
        <span className="sr-only">Loading your card</span>
      </div>
    );
  }
  if (card.isError) {
    return (
      <div className="flex flex-col items-center gap-3 px-gutter pt-16 text-center md:px-0">
        <p className="type-heading-4">We couldn&apos;t load your card</p>
        <p className="max-w-xs type-body-sm text-fg-muted">{card.error.message}</p>
        <Button
          variant="secondary"
          iconStart={<RefreshCwIcon aria-hidden />}
          onClick={() => void card.refetch()}
        >
          Try again
        </Button>
      </div>
    );
  }
  return card.data ? <CardHome card={card.data} /> : <GetCard />;
}
