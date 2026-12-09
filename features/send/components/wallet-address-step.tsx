"use client";

import { AlertTriangleIcon, ArrowRightIcon, ClipboardPasteIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import type { WalletNetwork, WalletToken } from "../api/schema";
import { addressFits, WALLET_STEPS } from "../lib/wallet";

export function AddressStep({
  network,
  token,
  address,
  onChange,
  onBack,
  onNext,
}: {
  network: WalletNetwork;
  token: WalletToken;
  address: string;
  onChange: (address: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const [hasTried, setHasTried] = useState(false);
  const fits = addressFits(network.family, address);
  const problem =
    hasTried && !fits
      ? address.trim()
        ? `That isn't a ${network.name} address. Check the network and that you copied all of it.`
        : "Paste the address you're sending to."
      : null;
  const paste = () =>
    navigator.clipboard
      .readText()
      .then((text) => onChange(text.trim()))
      .catch(() => onChange(address))
      .finally(() => setHasTried(true));

  return (
    <FlowScreen
      step={3}
      steps={WALLET_STEPS}
      onBack={onBack}
      title="Where's it going?"
      description={`Their ${token.symbol} address on ${network.name}.`}
      footer={
        <Button
          size="xl"
          className="w-full"
          iconEnd={<ArrowRightIcon aria-hidden />}
          onClick={() => {
            setHasTried(true);
            if (fits) onNext();
          }}
        >
          Continue
        </Button>
      }
    >
      <div className="flex flex-col gap-2">
        <label htmlFor="wallet-address" className="type-label text-fg-secondary">
          Wallet address
        </label>
        <textarea
          id="wallet-address"
          name="wallet-address"
          rows={3}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={address}
          onChange={(event) => {
            onChange(event.target.value.trim());
            setHasTried(false);
          }}
          aria-invalid={problem ? true : undefined}
          aria-describedby="wallet-address-hint"
          className="w-full resize-none rounded-control bg-surface-hover px-4 py-3 font-mono type-body wrap-anywhere text-fg placeholder:text-fg-muted aria-invalid:bg-error-bg-subtle"
        />
        <p
          id="wallet-address-hint"
          aria-live="polite"
          className={problem ? "type-body-sm text-error-text" : "type-body-sm text-fg-muted"}
        >
          {problem ?? "We check it again before anything moves."}
        </p>
        <Button
          variant="secondary"
          size="lg"
          className="w-fit"
          iconStart={<ClipboardPasteIcon aria-hidden />}
          onClick={() => void paste()}
        >
          Paste
        </Button>
      </div>

      <div className="flex gap-3 rounded-dialog bg-warning-bg-subtle p-4">
        <AlertTriangleIcon
          aria-hidden
          className="mt-0.5 size-glyph-sm shrink-0 text-warning-text"
        />
        <p className="type-body-sm text-fg-secondary">
          Crypto sent to a wrong address or network can&apos;t be brought back. Paste it, never type
          it.
        </p>
      </div>
    </FlowScreen>
  );
}
