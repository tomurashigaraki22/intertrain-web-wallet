"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useBalances } from "@/features/balances";
import { FundCard, fundRequest, useCard } from "@/features/cards";
import { PaymentFlow } from "@/features/payments";

export default function FundCardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const card = useCard();
  const balances = useBalances();
  const [amount, setAmount] = useState<bigint | null>(null);

  useEffect(() => {
    if (card.isSuccess && !card.data) router.replace("/cards/");
  }, [card.isSuccess, card.data, router]);

  if (!card.data) {
    return (
      <main
        className="mx-auto flex min-h-dvh w-full max-w-phone flex-col gap-6 bg-canvas px-6 pt-20"
        role="status"
      >
        <Skeleton className="h-12 rounded-pill" />
        <Skeleton className="mx-auto h-16 w-48" />
        <span className="sr-only">Loading your card</span>
      </main>
    );
  }

  return (
    <>
      <div hidden={amount !== null}>
        <FundCard
          card={card.data}
          availableKash={balances.data?.kash ?? null}
          onExit={() => router.push("/cards/")}
          onReview={setAmount}
        />
      </div>
      {amount !== null && (
        <PaymentFlow
          request={fundRequest(card.data, amount)}
          verb="Fund"
          onBack={() => setAmount(null)}
          onDone={() => {
            void queryClient.invalidateQueries({ queryKey: ["card"] });
            router.push("/cards/");
          }}
        />
      )}
    </>
  );
}
