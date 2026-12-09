"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useGoBack } from "@/hooks/use-go-back";
import { AddMoneyFlow } from "@/features/deposits";

// the bank's 3D Secure page sends the person back with ?deposit=; Flutterwave may tack its own query on
function AddMoney() {
  const router = useRouter();
  const goBack = useGoBack();
  const params = useSearchParams();
  const returnedDepositId =
    (params.get("deposit") ?? params.get("tx_ref"))?.split("?")[0] || undefined;
  return (
    <AddMoneyFlow
      key={returnedDepositId}
      returnedDepositId={returnedDepositId}
      onExit={() => goBack()}
      onDone={() => router.push("/")}
    />
  );
}

export default function AddMoneyPage() {
  return (
    <Suspense>
      <AddMoney />
    </Suspense>
  );
}
