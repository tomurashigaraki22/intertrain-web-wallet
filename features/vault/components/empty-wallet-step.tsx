"use client";

import { ArrowRightIcon, EmptyIcon, PencilIcon } from "@worldstreet/icons";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";

// a valid phrase with a typo opens someone else's empty wallet, so say so before saving it
export function EmptyWalletStep({
  onCheckWords,
  onContinue,
}: {
  onCheckWords: () => void;
  onContinue: () => void;
}) {
  return (
    <FlowScreen
      onBack={onCheckWords}
      title="This wallet is empty"
      description="These words opened a wallet with no money, no username and no history. If you expected money here, one word may be wrong or out of order."
      footer={
        <>
          <Button
            size="xl"
            className="w-full"
            iconStart={<PencilIcon aria-hidden />}
            onClick={onCheckWords}
          >
            Check my words
          </Button>
          <Button
            variant="ghost"
            size="xl"
            className="w-full"
            iconEnd={<ArrowRightIcon aria-hidden />}
            onClick={onContinue}
          >
            Continue with this wallet
          </Button>
        </>
      }
    >
      <div className="flex flex-1 items-center justify-center">
        <span className="grid size-28 place-items-center rounded-pill bg-surface-hover text-fg-muted">
          <EmptyIcon aria-hidden className="size-14" />
        </span>
      </div>
    </FlowScreen>
  );
}
