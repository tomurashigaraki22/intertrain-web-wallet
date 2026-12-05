"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import {
  CardReady,
  FreeCardReview,
  IssuingCard,
  NewCardFlow,
  issueFeeRequest,
  type CardKind,
  type NewCard,
} from "@/features/cards";
import { PaymentFlow } from "@/features/payments";
import { useAccount } from "@/features/account";
import { useVault } from "@/features/vault";

type Stage =
  | { name: "details" }
  | { name: "review"; order: NewCard }
  | { name: "issuing"; order: NewCard }
  | { name: "ready" };

// the type comes from the Cards tab link; anything else starts on virtual

export default function NewCardPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <NewCard />
    </Suspense>
  );
}

function NewCard() {
  const router = useRouter();
  const { data: vault } = useVault();
  const { data: account } = useAccount();
  const [stage, setStage] = useState<Stage>({ name: "details" });
  const [isPaid, setPaid] = useState(false);
  const [initialKind] = useState<CardKind>(
    useSearchParams().get("kind") === "physical" ? "physical" : "virtual"
  );
  const [card, setCard] = useState<Parameters<typeof CardReady>[0]["card"] | null>(null);

  const review = stage.name === "review" ? stage.order : null;
  const fee = review ? issueFeeRequest(review) : null;

  return (
    <>
      <div hidden={stage.name !== "details"}>
        <NewCardFlow
          initialKind={initialKind}
          suggestedName={
            account ? `${account.firstName} ${account.lastName}`.trim() : (vault?.firstName ?? "")
          }
          onExit={() => router.push("/cards/")}
          onReview={(order) => setStage({ name: "review", order })}
        />
      </div>
      {review &&
        (fee ? (
          <PaymentFlow
            request={fee}
            onBack={() => setStage({ name: "details" })}
            onPaid={() => setPaid(true)}
            onDone={() =>
              isPaid ? setStage({ name: "issuing", order: review }) : setStage({ name: "details" })
            }
          />
        ) : (
          <FreeCardReview
            order={review}
            onBack={() => setStage({ name: "details" })}
            onApproved={() => setStage({ name: "issuing", order: review })}
          />
        ))}
      {stage.name === "issuing" && (
        <IssuingCard
          order={stage.order}
          onBack={() => setStage({ name: "details" })}
          onIssued={(issued) => {
            setCard(issued);
            setStage({ name: "ready" });
          }}
        />
      )}
      {stage.name === "ready" && card && (
        <CardReady
          card={card}
          onDone={() => router.push("/cards/")}
          onFund={() => router.push("/cards/fund/")}
        />
      )}
    </>
  );
}
