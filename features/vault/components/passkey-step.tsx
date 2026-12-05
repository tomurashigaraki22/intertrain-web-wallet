"use client";

import { FaceIdIcon, LockIcon } from "@worldstreet/icons";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import { useEnablePasskey } from "../hooks/use-vault";

export function PasskeyStep({
  onBack,
  onDone,
  step,
  steps,
}: {
  onBack: () => void;
  onDone: (hasPasskey: boolean) => void;
  step: number;
  steps: number;
}) {
  const passkey = useEnablePasskey();

  return (
    <FlowScreen
      step={step}
      steps={steps}
      onBack={onBack}
      title="Open Kash with your face or fingerprint"
      description="A passkey stays on this phone. Nobody can open your wallet without you, not even us."
      footer={
        <>
          <Button
            size="xl"
            className="w-full"
            isLoading={passkey.isPending}
            iconStart={<FaceIdIcon aria-hidden />}
            onClick={() => passkey.mutate(undefined, { onSuccess: () => onDone(true) })}
          >
            {passkey.isPending ? "Waiting for your phone…" : "Turn on passkey"}
          </Button>
          <Button
            variant="ghost"
            size="xl"
            className="w-full"
            iconStart={<LockIcon aria-hidden />}
            onClick={() => onDone(false)}
          >
            Not now, use my PIN
          </Button>
        </>
      }
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-6">
        <span className="grid size-28 place-items-center rounded-pill bg-hero text-hero-fg">
          <FaceIdIcon aria-hidden className="size-14" />
        </span>
        {passkey.isError && (
          <p role="alert" className="max-w-xs text-center type-body-sm text-error-text">
            {passkey.error.message}
          </p>
        )}
      </div>
    </FlowScreen>
  );
}
