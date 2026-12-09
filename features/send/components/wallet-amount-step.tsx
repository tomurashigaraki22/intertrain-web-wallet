"use client";

import { ArrowRightIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Button } from "@/components/ui/button";
import { amountToKash, formatKash } from "@/lib/money";
import type { WalletNetwork, WalletToken } from "../api/schema";
import { useWalletNetworks, useWalletPrice } from "../hooks/use-send";
import { estimateReceive, shortAddress, walletSendFee, WALLET_STEPS } from "../lib/wallet";
import type { WalletOrder } from "./wallet-flow";

export function AmountStep({
  network,
  token,
  address,
  availableKash,
  onBack,
  onReview,
}: {
  network: WalletNetwork;
  token: WalletToken;
  address: string;
  availableKash: bigint | null;
  onBack: () => void;
  onReview: (order: WalletOrder) => void;
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const networks = useWalletNetworks();
  const price = useWalletPrice({ chainId: network.chainId, token: token.symbol });
  const kash = value ? amountToKash(Number(value)) : 0n;
  const minKash = networks.data?.minKash ?? null;

  const submit = () => {
    if (minKash !== null && kash < minKash) {
      return setError(`Send at least ${formatKash(minKash)} to a wallet.`);
    }
    if (price.data && Number(kash) / 1_000_000 <= price.data.networkCost) {
      return setError("That won't cover the network's cost. Send a little more.");
    }
    if (availableKash !== null && kash + walletSendFee(kash) > availableKash) {
      return setError("That and the fee come to more than you have in Kash ESP.");
    }
    onReview({ network, token, address, kash });
  };

  return (
    <FlowScreen
      step={4}
      steps={WALLET_STEPS}
      onBack={onBack}
      title="How much?"
      footer={
        <Button
          size="xl"
          className="w-full"
          isLoading={networks.isPending}
          disabled={kash === 0n}
          iconEnd={<ArrowRightIcon aria-hidden />}
          onClick={submit}
        >
          Review
        </Button>
      }
    >
      <p className="-mt-4 w-fit self-center rounded-pill bg-surface-default px-3.5 py-1.5 type-label-sm">
        {token.symbol} on {network.name} ·{" "}
        <span className="font-mono">{shortAddress(address)}</span>
      </p>
      <AmountPad
        unit="Kash"
        value={value}
        onChange={(next) => {
          setValue(next);
          setError(null);
        }}
        error={error}
        hint={
          <span className="flex flex-col items-center gap-1">
            <span className="text-fg-secondary">
              They get{" "}
              <span className="font-semibold text-fg tabular-nums">
                {price.data
                  ? `≈ ${estimateReceive(kash, token.symbol, price.data)}`
                  : price.isError
                    ? "shown on review"
                    : "…"}
              </span>
            </span>
            {availableKash !== null && (
              <span className="type-caption text-fg-muted">
                Kash ESP {formatKash(availableKash)}
              </span>
            )}
          </span>
        }
      />
    </FlowScreen>
  );
}
