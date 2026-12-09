"use client";

import { useState, type ReactNode } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import { ListGroup, ListRow } from "@/components/ui/list-group";
import { Skeleton } from "@/components/ui/skeleton";
import { amountToKash } from "@/lib/money";
import type { WalletNetwork, WalletToken } from "../api/schema";
import { useWalletNetworks, useWalletPrice } from "../hooks/use-send";
import { estimateReceive, WALLET_STEPS } from "../lib/wallet";
import { AddressStep } from "./wallet-address-step";
import { AmountStep } from "./wallet-amount-step";

export type WalletOrder = {
  network: WalletNetwork;
  token: WalletToken;
  address: string;
  kash: bigint;
};

type Step = "network" | "token" | "address" | "amount";

// pick the network, the token they get, paste their address, then the amount
export function WalletFlow({
  availableKash,
  onExit,
  onReview,
}: {
  availableKash: bigint | null;
  onExit: () => void;
  onReview: (order: WalletOrder) => void;
}) {
  const [step, setStep] = useState<Step>("network");
  const [network, setNetwork] = useState<WalletNetwork | null>(null);
  const [token, setToken] = useState<WalletToken | null>(null);
  const [address, setAddress] = useState("");

  if (step === "token" && network) {
    return (
      <FlowScreen
        step={2}
        steps={WALLET_STEPS}
        onBack={() => setStep("network")}
        title="What should they get?"
        description={`Tokens you can send on ${network.name}. Your Kash is converted for you.`}
      >
        <ListGroup>
          {network.tokens.map((option) => (
            <TokenRow
              key={option.symbol}
              network={network}
              token={option}
              onPick={() => {
                setToken(option);
                setStep("address");
              }}
            />
          ))}
        </ListGroup>
      </FlowScreen>
    );
  }

  if (step === "address" && network && token) {
    return (
      <AddressStep
        network={network}
        token={token}
        address={address}
        onChange={setAddress}
        onBack={() => setStep(network.tokens.length > 1 ? "token" : "network")}
        onNext={() => setStep("amount")}
      />
    );
  }

  if (step === "amount" && network && token) {
    return (
      <AmountStep
        network={network}
        token={token}
        address={address}
        availableKash={availableKash}
        onBack={() => setStep("address")}
        onReview={onReview}
      />
    );
  }

  return (
    <NetworkStep
      onExit={onExit}
      onPick={(picked) => {
        setNetwork(picked);
        setAddress("");
        const only = picked.tokens.length === 1 ? picked.tokens[0] : undefined;
        setToken(only ?? null);
        setStep(only ? "address" : "token");
      }}
    />
  );
}

function NetworkStep({
  onExit,
  onPick,
}: {
  onExit: () => void;
  onPick: (network: WalletNetwork) => void;
}) {
  const networks = useWalletNetworks();
  return (
    <FlowScreen
      step={1}
      steps={WALLET_STEPS}
      onBack={onExit}
      title="Which network?"
      description="Pick the network their wallet or exchange uses. If you're not sure, ask them."
    >
      {networks.isPending ? (
        <div className="flex flex-col gap-2 rounded-dialog bg-surface-default p-1.5">
          {[0, 1, 2, 3, 4].map((row) => (
            <Skeleton key={row} className="h-14 w-full rounded-card" />
          ))}
        </div>
      ) : networks.isError ? (
        <Notice
          text={networks.error.message}
          action={
            <Button variant="secondary" size="sm" onClick={() => void networks.refetch()}>
              Try again
            </Button>
          }
        />
      ) : networks.data.networks.length === 0 ? (
        <Notice text="Sending to crypto wallets isn't available right now. Check back soon." />
      ) : (
        <ListGroup>
          {networks.data.networks.map((option) => (
            <ListRow
              key={option.chainId}
              title={option.name}
              detail={option.tokens.map((t) => t.symbol).join(", ")}
              onSelect={() => onPick(option)}
            />
          ))}
        </ListGroup>
      )}
    </FlowScreen>
  );
}

function TokenRow({
  network,
  token,
  onPick,
}: {
  network: WalletNetwork;
  token: WalletToken;
  onPick: () => void;
}) {
  const price = useWalletPrice({ chainId: network.chainId, token: token.symbol });
  const trailing = price.isPending ? (
    <Skeleton className="h-4 w-24" />
  ) : price.isError ? (
    <span className="type-caption text-fg-muted">Price unavailable</span>
  ) : (
    <span className="flex flex-col items-end text-right">
      <span className="type-body-sm font-medium tabular-nums">
        ≈ {estimateReceive(amountToKash(100), token.symbol, price.data)}
      </span>
      <span className="type-caption text-fg-muted">for 100 Kash</span>
    </span>
  );
  return <ListRow title={token.symbol} detail={token.name} trailing={trailing} onSelect={onPick} />;
}

function Notice({ text, action }: { text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-dialog bg-surface-default p-4">
      <p role="status" className="type-body-sm text-fg-secondary">
        {text}
      </p>
      {action}
    </div>
  );
}

export function walletRequest(order: WalletOrder) {
  return {
    kind: "send" as const,
    pocket: "kash" as const,
    title: `${order.token.symbol} wallet`,
    detail: `On ${order.network.name}`,
    party: { type: "self" as const },
    amount: { unit: "kash" as const, value: order.kash },
    rows: [
      ["Network", order.network.name],
      ["To", order.address],
    ] as [string, string][],
    target: {
      kind: "wallet" as const,
      chainId: order.network.chainId,
      token: order.token.symbol,
      address: order.address,
    },
  };
}
