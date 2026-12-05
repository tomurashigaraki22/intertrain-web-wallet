"use client";

import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CheckIcon,
  ClipboardPasteIcon,
  ClockIcon,
} from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { dollarsToKash, formatKashDollars } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
  addressFamily,
  networksFor,
  shortAddress,
  tokensOn,
  type Network,
  type Token,
} from "../api/chains";
import type { WalletQuote } from "../api/schema";
import { useWalletQuote } from "../hooks/use-send";
import { NetworkMark, TokenMark } from "./token-mark";

const MIN_KASH = dollarsToKash(5);

export type WalletOrder = {
  address: string;
  network: Network;
  token: Token;
  kash: bigint;
  receive: string;
  networkCost: number;
};

function receiveText(dollars: number, token: Token, quote: WalletQuote) {
  const units = Math.max(0, dollars - quote.networkCost) * quote.perKash;
  const digits = token.isDollar ? 2 : units < 0.01 ? 6 : 4;
  return `${units.toLocaleString("en-NG", { maximumFractionDigits: digits })} ${token.symbol}`;
}

type Step = "address" | "network" | "token" | "amount";

export function WalletFlow({
  availableKash,
  onExit,
  onReview,
}: {
  availableKash: bigint | null;
  onExit: () => void;
  onReview: (order: WalletOrder) => void;
}) {
  const [step, setStep] = useState<Step>("address");
  const [address, setAddress] = useState("");
  const [network, setNetwork] = useState<Network | null>(null);
  const [token, setToken] = useState<Token | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [hasTried, setHasTried] = useState(false);
  const quote = useWalletQuote(token?.symbol ?? null, network?.id ?? null);

  const family = addressFamily(address);

  if (step === "address") {
    const addressError =
      hasTried && !family
        ? address.trim()
          ? "That doesn't look like a wallet address. Check you copied all of it."
          : "Paste the wallet address you're sending to."
        : null;
    const next = () => {
      setHasTried(true);
      if (!family) return;
      const options = networksFor(family);
      if (options.length === 1 && options[0]) {
        setNetwork(options[0]);
        setStep("token");
      } else setStep("network");
    };
    return (
      <FlowScreen
        step={1}
        steps={5}
        onBack={onExit}
        title="Where's it going?"
        description="Paste the address from the wallet or exchange you're sending to."
        footer={
          <Button
            size="xl"
            className="w-full"
            iconEnd={<ArrowRightIcon aria-hidden />}
            onClick={next}
          >
            Continue
          </Button>
        }
      >
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-2">
            <span className="flex items-center justify-between">
              <span className="type-label text-fg-secondary">Wallet address</span>
              {family && (
                <Badge tone="success" variant="subtle" size="xs" icon={<CheckIcon aria-hidden />}>
                  Looks right
                </Badge>
              )}
            </span>
            <textarea
              name="wallet-address"
              rows={3}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="0x… or T… or bc1…"
              value={address}
              onChange={(event) => {
                setAddress(event.target.value.trim());
                setHasTried(false);
              }}
              aria-invalid={addressError ? true : undefined}
              aria-describedby="address-hint"
              className="w-full resize-none rounded-control bg-surface-hover px-4 py-3 font-mono type-body break-all text-fg placeholder:text-fg-muted aria-invalid:rounded-b-none aria-invalid:border-b-2 aria-invalid:border-error-default aria-invalid:bg-error-bg-subtle"
            />
          </label>
          <p
            id="address-hint"
            aria-live="polite"
            className={addressError ? "type-body-sm text-error-text" : "type-body-sm text-fg-muted"}
          >
            {addressError ??
              (family
                ? `Works on ${networksFor(family)
                    .map((option) => option.name)
                    .join(", ")}.`
                : "We'll check it before anything moves.")}
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="w-fit"
            iconStart={<ClipboardPasteIcon aria-hidden />}
            onClick={() =>
              navigator.clipboard
                .readText()
                .then((pasted) => {
                  setAddress(pasted.trim());
                  setHasTried(true);
                })
                .catch(() => setHasTried(true))
            }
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
            Crypto sent to the wrong address can&apos;t be brought back. Copy and paste it, never
            type it.
          </p>
        </div>
      </FlowScreen>
    );
  }

  if (step === "network" && family) {
    return (
      <FlowScreen
        step={2}
        steps={5}
        onBack={() => setStep("address")}
        title="Which network?"
        description="Pick the one their wallet uses. If you're unsure, ask them."
      >
        <ChipSummary address={address} />
        <ul className="flex flex-col gap-2">
          {networksFor(family).map((option, index) => (
            <li key={option.id}>
              <button
                type="button"
                onClick={() => {
                  setNetwork(option);
                  setToken(null);
                  setStep("token");
                }}
                className={cn(
                  "press flex w-full cursor-pointer items-center gap-3 rounded-dialog bg-surface-default px-4 py-3.5 text-left transition-[background-color,scale] hover:bg-surface-hover",
                  network?.id === option.id && "ring-1 ring-brand-border ring-inset"
                )}
              >
                <NetworkMark network={option} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="type-body font-medium">{option.name}</span>
                  <span className="type-caption text-fg-muted">{networkHint(option)}</span>
                </span>
                {index === 0 && (
                  <Badge tone="brand" variant="subtle" size="xs">
                    Cheapest
                  </Badge>
                )}
                <ArrowRightIcon aria-hidden className="size-glyph-sm text-fg-muted" />
              </button>
            </li>
          ))}
        </ul>
      </FlowScreen>
    );
  }

  if (step === "token" && network) {
    return (
      <FlowScreen
        step={3}
        steps={5}
        onBack={() =>
          networksFor(network.family).length > 1 ? setStep("network") : setStep("address")
        }
        title="What do they get?"
        description="You send Kash. Dextopus swaps it so they receive the token they want."
      >
        <ChipSummary address={address} network={network} />
        <TokenList
          network={network}
          onPick={(picked) => {
            setToken(picked);
            setStep("amount");
          }}
        />
      </FlowScreen>
    );
  }

  if (step === "amount" && network && token) {
    const dollars = Number(value || "0");
    const kash = value ? dollarsToKash(dollars) : 0n;
    const submit = () => {
      if (!quote.data) return;
      if (kash < MIN_KASH)
        return setError(`Send at least ${formatKashDollars(MIN_KASH)} to a wallet.`);
      if (dollars <= quote.data.networkCost) return setError("That won't cover the network cost.");
      if (availableKash !== null && kash > availableKash) {
        return setError("That's more than you have in Kash ESP.");
      }
      onReview({
        address,
        network,
        token,
        kash,
        receive: receiveText(dollars, token, quote.data),
        networkCost: quote.data.networkCost,
      });
    };
    return (
      <FlowScreen
        step={4}
        steps={5}
        onBack={() => setStep("token")}
        title="How much?"
        footer={
          <Button
            size="xl"
            className="w-full"
            isLoading={quote.isPending}
            iconEnd={<ArrowRightIcon aria-hidden />}
            onClick={submit}
          >
            Review
          </Button>
        }
      >
        <div className="-mt-4 flex items-center gap-2 self-center rounded-pill bg-surface-default py-1.5 pr-3.5 pl-1.5">
          <TokenMark symbol={token.symbol} className="size-7 text-14" />
          <span className="type-label-sm">
            {token.symbol} on {network.name} · {shortAddress(address)}
          </span>
        </div>
        <AmountPad
          symbol="$"
          value={value}
          onChange={(next) => {
            setValue(next);
            setError(null);
          }}
          maxDigits={7}
          error={error}
          hint={
            <span className="flex flex-col items-center gap-1">
              <span className="text-fg-secondary">
                They get{" "}
                <span className="font-semibold text-fg tabular-nums">
                  {quote.data ? `≈ ${receiveText(dollars, token, quote.data)}` : "…"}
                </span>
              </span>
              {availableKash !== null && (
                <span className="type-caption text-fg-muted">
                  Kash ESP {formatKashDollars(availableKash)}
                </span>
              )}
            </span>
          }
        />
      </FlowScreen>
    );
  }

  return null;
}

function networkHint(network: Network) {
  const time = network.minutes <= 1 ? "under a minute" : `about ${network.minutes} minutes`;
  return `About $${network.typicalCost.toFixed(2)} · ${time}`;
}

function ChipSummary({ address, network }: { address: string; network?: Network }) {
  return (
    <p className="-mt-4 w-fit rounded-pill bg-surface-default px-3.5 py-1.5 font-mono type-label-sm">
      {shortAddress(address)}
      {network && <span className="font-sans text-fg-muted"> · {network.name}</span>}
    </p>
  );
}

function TokenRow({
  token,
  network,
  onPick,
}: {
  token: Token;
  network: Network;
  onPick: () => void;
}) {
  const quote = useWalletQuote(token.symbol, network.id);
  return (
    <button
      type="button"
      onClick={onPick}
      className="press flex w-full cursor-pointer items-center gap-3 rounded-dialog bg-surface-default px-4 py-3.5 text-left transition-[background-color,scale] hover:bg-surface-hover"
    >
      <TokenMark symbol={token.symbol} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-2">
          <span className="type-body font-medium">{token.symbol}</span>
          {token.isDollar && (
            <Badge tone="success" variant="subtle" size="xs">
              Dollar
            </Badge>
          )}
        </span>
        <span className="type-caption text-fg-muted">{token.name}</span>
      </span>
      <span className="flex flex-col items-end gap-0.5 text-right">
        {quote.isPending ? (
          <Skeleton className="h-4 w-20" />
        ) : quote.isError ? (
          <span className="type-caption text-fg-muted">Price unavailable</span>
        ) : (
          <>
            <span className="type-body-sm font-medium tabular-nums">
              $100 ≈ {receiveText(100, token, quote.data)}
            </span>
            <span className="flex items-center gap-1 type-caption text-fg-muted">
              <ClockIcon aria-hidden className="size-glyph-xs" />~{quote.data.minutes} min
            </span>
          </>
        )}
      </span>
    </button>
  );
}

function TokenList({ network, onPick }: { network: Network; onPick: (token: Token) => void }) {
  return (
    <ul className="flex flex-col gap-2">
      {tokensOn(network.id).map((token) => (
        <li key={token.symbol}>
          <TokenRow token={token} network={network} onPick={() => onPick(token)} />
        </li>
      ))}
    </ul>
  );
}

export function walletRequest(order: WalletOrder) {
  return {
    kind: "send" as const,
    pocket: "kash" as const,
    title: `${order.token.symbol} wallet`,
    detail: shortAddress(order.address),
    party: { type: "self" as const },
    amount: { unit: "kash" as const, value: order.kash },
    rows: [
      ["To", shortAddress(order.address)],
      ["Network", order.network.name],
      ["They get", `≈ ${order.receive}`],
      ["Network cost", `$${order.networkCost.toFixed(2)}, taken from what they get`],
      ["Swap", "By Dextopus"],
    ] as [string, string][],
  };
}
