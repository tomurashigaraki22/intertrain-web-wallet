"use client";

import {
  ArrowDownIcon,
  PlusIcon,
  RefreshCwIcon,
  SnowflakeIcon,
  TrashIcon,
  WalletIcon,
} from "@worldstreet/icons";
import { useRef, useState } from "react";
import { AmountPad } from "@/components/ui/amount-pad";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { KashCardArt } from "@/components/ui/kash-card-art";
import { PinPad } from "@/components/ui/pin-pad";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { formatKash } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { CardTap } from "@/lib/card-tap";
import type { KashCard, LiveCardAccount } from "../api/schema";
import { useCardAccount, useCardAction, useTopUpCard } from "../hooks/use-card";
import { baseUnits } from "@/lib/card-pin";
import { canReadTaps, readTap, TapRefused } from "@/lib/card-tap";
import { TapRefusedPrompt } from "@/components/ui/tap-refused-prompt";

const micro = (wsk: string) => BigInt(baseUnits(wsk));
const wskText = (value: string) => (Number(value) > 0 ? Number(value).toFixed(2) : "");
const date = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short" });

type Panel = "topup" | "withdraw" | "link" | null;

export function CardsTab() {
  const account = useCardAccount();

  if (account.isPending) {
    return (
      <div className="flex flex-col gap-6 px-gutter pt-2 md:px-0" role="status">
        <Skeleton className="mx-auto aspect-[1.586] w-full max-w-80 rounded-card" />
        <Skeleton className="h-12 w-40" />
        <span className="sr-only">Loading your card</span>
      </div>
    );
  }
  if (account.isError) {
    return (
      <div className="flex flex-col items-center gap-3 px-gutter pt-16 text-center md:px-0">
        <p className="type-heading-4">We couldn&apos;t load your card</p>
        <p className="max-w-xs type-body-sm text-fg-muted">{account.error.message}</p>
        <Button
          variant="secondary"
          iconStart={<RefreshCwIcon aria-hidden />}
          onClick={() => void account.refetch()}
        >
          Try again
        </Button>
      </div>
    );
  }
  if (!account.data.enabled) {
    return (
      <div className="flex flex-col items-center gap-4 px-gutter pt-10 text-center md:px-0">
        <KashCardArt kind="Physical" className="w-64 opacity-disabled" />
        <p className="type-heading-4">Kash Card is coming soon</p>
        <p className="max-w-xs type-body-sm text-fg-muted">
          Tap your card to give and pay at church. We&apos;ll let you know when it&apos;s on.
        </p>
      </div>
    );
  }
  return <CardHome account={account.data} />;
}

function CardHome({ account }: { account: LiveCardAccount }) {
  const [panel, setPanel] = useState<Panel>(null);
  const live = account.cards.filter((card) => card.state !== "retired");
  const close = () => setPanel(null);

  return (
    <div className="flex flex-col gap-6 px-gutter pt-2 pb-8 md:px-0">
      <KashCardArt
        kind="Physical"
        last4={live[0]?.displayNumber.slice(-4) ?? "0000"}
        className="mx-auto w-full max-w-80"
      />
      <section className="flex flex-col items-center gap-1 text-center">
        <span className="type-caption text-fg-muted">Card balance</span>
        <span className="type-display-number tabular-nums">
          {formatKash(micro(account.available))}
        </span>
        <span className="type-caption text-fg-muted">
          Spent today {formatKash(micro(account.spentToday))}
        </span>
      </section>

      {/* card money only works once a card is linked; until then topping up would strand it */}
      <div className={cn("grid gap-2", live.length > 0 ? "grid-cols-3" : "grid-cols-1")}>
        {live.length > 0 && (
          <Button
            variant="secondary"
            iconStart={<PlusIcon aria-hidden />}
            onClick={() => setPanel("topup")}
          >
            Top up
          </Button>
        )}
        {live.length > 0 && (
          <Button
            variant="secondary"
            iconStart={<ArrowDownIcon aria-hidden />}
            onClick={() => setPanel("withdraw")}
            disabled={micro(account.available) === 0n || !account.pinSet}
          >
            To Kash
          </Button>
        )}
        <Button
          variant="secondary"
          iconStart={<WalletIcon aria-hidden />}
          onClick={() => setPanel("link")}
        >
          Link card
        </Button>
      </div>

      <section aria-labelledby="my-cards" className="flex flex-col gap-2">
        <h2 id="my-cards" className="px-1 type-label text-fg-secondary">
          Your cards
        </h2>
        {live.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-dialog bg-surface-default px-4 py-6 text-center">
            <p className="type-body font-medium">No card linked yet</p>
            <p className="max-w-xs type-body-sm text-fg-muted">
              Got a Kash Card from church? Link it by tapping it on your phone.
            </p>
            <Button className="mt-2" onClick={() => setPanel("link")}>
              Link a card
            </Button>
          </div>
        ) : (
          <ul className="flex flex-col rounded-dialog bg-surface-default p-1">
            {live.map((card) => (
              <CardRow key={card.id} card={card} account={account} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="card-activity" className="flex flex-col gap-2">
        <h2 id="card-activity" className="px-1 type-label text-fg-secondary">
          Card payments
        </h2>
        {account.payments.length === 0 ? (
          <p className="rounded-dialog bg-surface-default px-4 py-5 text-center type-body-sm text-fg-muted">
            Taps at church will show here.
          </p>
        ) : (
          <ul className="flex flex-col rounded-dialog bg-surface-default p-1">
            {account.payments.map((payment) => (
              <li key={payment.id} className="flex items-center gap-3 px-3 py-3">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate type-body font-medium">
                    {payment.merchant ?? "Card payment"}
                  </span>
                  <span className="type-caption text-fg-muted">
                    {date.format(new Date(payment.at))}
                    {payment.card ? ` · Card ${payment.card.slice(-4)}` : ""}
                    {payment.status === "declined" ? " · Declined" : ""}
                  </span>
                </span>
                <span className="type-body font-semibold tabular-nums">
                  −{formatKash(micro(payment.amount))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <TopUpSheet account={account} isOpen={panel === "topup"} onClose={close} />
      <WithdrawSheet account={account} isOpen={panel === "withdraw"} onClose={close} />
      <LinkSheet account={account} isOpen={panel === "link"} onClose={close} />
    </div>
  );
}

function CardRow({ card, account }: { card: KashCard; account: LiveCardAccount }) {
  const action = useCardAction(account);
  const [isConfirmingRetire, setIsConfirmingRetire] = useState(false);
  const frozen = card.state === "frozen";
  const run = (type: "freeze" | "unfreeze" | "retire", done: string) =>
    action.mutate(
      { type, cardId: card.id },
      {
        onSuccess: () => toast.success(done),
        onError: (error) => toast.error("That didn't work", { description: error.message }),
      }
    );

  return (
    <li className="flex flex-col gap-2 px-3 py-3">
      <div className="flex items-center gap-3">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="type-body font-medium tabular-nums">Card {card.displayNumber}</span>
          <span className="type-caption text-fg-muted">
            Linked {date.format(new Date(card.linkedAt))}
          </span>
        </span>
        {frozen && (
          <Badge tone="neutral" variant="subtle" size="xs">
            Frozen
          </Badge>
        )}
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="secondary"
          iconStart={<SnowflakeIcon aria-hidden />}
          isLoading={action.isPending}
          onClick={() =>
            run(frozen ? "unfreeze" : "freeze", frozen ? "Card unfrozen" : "Card frozen")
          }
        >
          {frozen ? "Unfreeze" : "Freeze"}
        </Button>
        {isConfirmingRetire ? (
          <Button
            size="sm"
            variant="destructive"
            isLoading={action.isPending}
            onClick={() => run("retire", "Card removed")}
          >
            Remove for good
          </Button>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            iconStart={<TrashIcon aria-hidden />}
            onClick={() => setIsConfirmingRetire(true)}
          >
            Lost card
          </Button>
        )}
      </div>
    </li>
  );
}

function Panel({
  isOpen,
  onClose,
  title,
  description,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="bottom"
        className="max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        <SheetHeader className="p-0 text-left">
          <SheetTitle className="type-heading-3">{title}</SheetTitle>
          <SheetDescription className="type-body-sm text-fg-muted">{description}</SheetDescription>
        </SheetHeader>
        <div className="mt-6 flex flex-col gap-4">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

function TopUpSheet({
  account,
  isOpen,
  onClose,
}: {
  account: LiveCardAccount;
  isOpen: boolean;
  onClose: () => void;
}) {
  const topUp = useTopUpCard(account);
  const [value, setValue] = useState("");
  const amount = value ? BigInt(baseUnits(value)) : 0n;
  const closed = !account.fundingAddress;
  return (
    <Panel
      isOpen={isOpen}
      onClose={onClose}
      title="Top up card"
      description={
        closed
          ? "Card top ups aren't open yet. Check back soon."
          : "From your Kash balance. The network keeps 0.001 Kash per top up."
      }
    >
      {!closed && (
        <>
          <AmountPad
            unit="Kash"
            value={value}
            onChange={setValue}
            maxDigits={6}
            presets={["5", "10", "25", "50"].map((v) => ({ label: `${v} Kash`, value: v }))}
            error={topUp.isError ? topUp.error.message : null}
          />
          <Button
            size="xl"
            disabled={amount <= 1000n}
            isLoading={topUp.isPending}
            onClick={() =>
              topUp.mutate(amount, {
                onSuccess: () => {
                  toast.success("Top up sent. It lands on your card in a few minutes.");
                  setValue("");
                  onClose();
                },
              })
            }
          >
            Top up {amount > 0n ? formatKash(amount) : ""}
          </Button>
        </>
      )}
    </Panel>
  );
}

function WithdrawSheet({
  account,
  isOpen,
  onClose,
}: {
  account: LiveCardAccount;
  isOpen: boolean;
  onClose: () => void;
}) {
  const action = useCardAction(account);
  const [value, setValue] = useState("");
  const [pin, setPin] = useState("");
  const [step, setStep] = useState<"amount" | "pin">("amount");
  const amount = value ? BigInt(baseUnits(value)) : 0n;
  const tooMuch = amount > micro(account.available);
  const reset = () => {
    setValue("");
    setPin("");
    setStep("amount");
    action.reset();
    onClose();
  };
  return (
    <Panel
      isOpen={isOpen}
      onClose={reset}
      title="Move to Kash"
      description="From your card balance back to your Kash balance."
    >
      {step === "amount" ? (
        <>
          <AmountPad
            unit="Kash"
            value={value}
            onChange={setValue}
            maxDigits={6}
            presets={[{ label: "All", value: wskText(account.available) }]}
            error={tooMuch ? "That's more than is on the card." : null}
          />
          <Button size="xl" disabled={amount === 0n || tooMuch} onClick={() => setStep("pin")}>
            Continue
          </Button>
        </>
      ) : (
        <PinPad
          label="Card PIN"
          value={pin}
          isBusy={action.isPending}
          error={action.isError ? action.error.message : null}
          onChange={(next) => {
            setPin(next);
            if (next.length < 4) return;
            action.mutate(
              { type: "withdraw", amount: value, pin: next },
              {
                onSuccess: () => {
                  toast.success(`${formatKash(amount)} is on its way to Kash`);
                  reset();
                },
                onError: () => setPin(""),
              }
            );
          }}
        />
      )}
    </Panel>
  );
}

export function LinkSheet({
  account,
  isOpen,
  onClose,
}: {
  account: LiveCardAccount;
  isOpen: boolean;
  onClose: () => void;
}) {
  const action = useCardAction(account);
  const [tap, setTap] = useState<CardTap | null>(null);
  const [pin, setPin] = useState("");
  const [isReading, setIsReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<TapRefused | null>(null);
  const abort = useRef<AbortController | null>(null);
  const reset = () => {
    abort.current?.abort();
    setTap(null);
    setPin("");
    setError(null);
    setRefusal(null);
    setIsReading(false);
    action.reset();
    onClose();
  };
  const scan = async () => {
    setError(null);
    setRefusal(null);
    setIsReading(true);
    abort.current = new AbortController();
    try {
      setTap(await readTap(abort.current.signal));
    } catch (failure) {
      if (failure instanceof TapRefused) setRefusal(failure);
      else
        setError(failure instanceof Error ? failure.message : "Couldn't read the card. Tap again.");
    } finally {
      setIsReading(false);
    }
  };

  return (
    <Panel
      isOpen={isOpen}
      onClose={reset}
      title="Link a card"
      description={
        tap
          ? account.pinSet
            ? "Enter your card PIN."
            : "Choose a 4-digit card PIN. You'll enter it on every tap."
          : "Hold your Kash Card against the back of your phone."
      }
    >
      {!canReadTaps() ? (
        <p className="rounded-card bg-surface-default px-4 py-4 type-body-sm text-fg-secondary">
          This phone can&apos;t read cards here. Update the Kash app, or open Kash in Chrome on an
          Android phone, to link your card. Cards you&apos;ve already linked work everywhere.
        </p>
      ) : refusal ? (
        <TapRefusedPrompt refusal={refusal} onRetry={() => void scan()} />
      ) : !tap ? (
        <>
          {error && <p className="type-body-sm text-error-text">{error}</p>}
          <Button size="xl" isLoading={isReading} onClick={() => void scan()}>
            {isReading ? "Tap your card now" : "Start reading"}
          </Button>
        </>
      ) : (
        <PinPad
          label="Card PIN"
          value={pin}
          isBusy={action.isPending}
          error={action.isError ? action.error.message : null}
          onChange={(next) => {
            setPin(next);
            if (next.length < 4) return;
            action.mutate(
              { type: "link", tap, pin: next },
              {
                onSuccess: () => {
                  toast.success("Card linked");
                  reset();
                },
                // a tap works once, so a failed link needs a fresh tap
                onError: (failure) => {
                  setPin("");
                  setTap(null);
                  setError(failure.message);
                },
              }
            );
          }}
        />
      )}
    </Panel>
  );
}
