"use client";

import { LockIcon } from "@worldstreet/icons";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { KashCardArt } from "@/components/ui/kash-card-art";
import { useApprove } from "@/hooks/use-approve";
import type { NewCard } from "../api/schema";

// a free card costs nothing, but still only appears after the person approves it
export function FreeCardReview({
  order,
  onBack,
  onApproved,
}: {
  order: NewCard;
  onBack: () => void;
  onApproved: () => void;
}) {
  const approve = useApprove();
  const rows: [string, React.ReactNode][] = [
    ["Card", order.kind === "virtual" ? "Virtual Kash Card" : "Physical Kash Card"],
    ["Name on card", order.nameOnCard.toUpperCase()],
    ["Network", "Freedom"],
    [
      "Fee",
      <Badge key="fee" tone="success" variant="subtle" size="sm">
        Free
      </Badge>,
    ],
  ];

  return (
    <FlowScreen
      onBack={onBack}
      title="Check the details"
      description="You can freeze or remove the card at any time."
      footer={
        <Button
          size="xl"
          className="w-full"
          iconStart={<LockIcon aria-hidden />}
          onClick={async () => {
            const approval = await approve({ title: "Get a virtual Kash Card", amount: "Free" });
            if (approval) onApproved();
          }}
        >
          Get my card
        </Button>
      }
    >
      <KashCardArt
        kind={order.kind === "virtual" ? "Virtual" : "Physical"}
        holder={order.nameOnCard.toUpperCase()}
        className="mx-auto w-full max-w-80 shadow-modal"
      />
      <dl className="flex flex-col rounded-dialog bg-surface-default px-4 py-1">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-4 border-b border-line-subtle py-3.5 last:border-b-0"
          >
            <dt className="type-body-sm text-fg-muted">{label}</dt>
            <dd className="text-right type-body-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </FlowScreen>
  );
}
