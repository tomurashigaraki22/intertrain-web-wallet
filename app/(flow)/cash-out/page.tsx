"use client";

import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import { priced, useBalances, useMoveBalance } from "@/features/balances";
import { CashOutFlow } from "@/features/cashout";
import { useGoBack } from "@/hooks/use-go-back";
import { formatKash } from "@/lib/money";

// cash out is the Kash to Spend move: the backend credits naira at the Spend rate
export default function CashOutPage() {
  const router = useRouter();
  const goBack = useGoBack();
  const balances = useBalances();
  const move = useMoveBalance();
  const price = balances.data ? priced(balances.data, "NGN") : null;

  return (
    <CashOutFlow
      availableKash={balances.data?.kash ?? null}
      rate={price?.rate ?? null}
      isMoving={move.isPending}
      moveError={move.isError ? move.error.message : null}
      onExit={() => goBack()}
      onCashOut={(kash) =>
        move.mutate(
          { from: "kash", amount: kash },
          {
            onSuccess: () => {
              toast.success(`Cashed out ${formatKash(kash)} to Spend`);
              router.push("/");
            },
          }
        )
      }
    />
  );
}
