"use client";

import { LockIcon, RefreshCwIcon, TimerIcon } from "@worldstreet/icons";
import { useEffect, useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PartyMark } from "@/components/ui/party-mark";
import { Skeleton } from "@/components/ui/skeleton";
import { SlideToConfirm } from "@/components/ui/slide-to-confirm";
import { useApprove } from "@/hooks/use-approve";
import type { PaymentRequest, PaymentResult, Quote } from "../api/schema";
import { usePay, useQuote } from "../hooks/use-payment";
import { formatAmount } from "./format";
import { Processing } from "./processing";
import { Receipt } from "./receipt";

const shortAddress = (address: string) => `${address.slice(0, 10)}…${address.slice(-6)}`;

const POCKET = { kash: "Kash ESP", spendable: "Spend" } as const;
const RATE_LOCKED = new Set<PaymentRequest["kind"]>(["send_abroad", "send"]);

// Kash to a Kash user doesn't convert, so there is no rate to lock
function isRateLocked(request: PaymentRequest) {
  return RATE_LOCKED.has(request.kind) && request.party.type !== "person";
}
// crypto that leaves the wallet can't be pulled back, so these take a deliberate slide first
const SLIDE_TO = new Set<PaymentRequest["kind"]>(["send"]);

type FlowProps = {
  request: PaymentRequest;
  onBack: () => void;
  onDone: () => void;
  // the verb on the pay button and the receipt, e.g. "Pay", "Send", "Cash out"
  verb?: string;
  // runs once money has gone, for follow-ups such as saving the recipient
  onPaid?: (result: PaymentResult) => void;
};

// review, approve, pay, receipt: the same four steps for every outgoing payment
export function PaymentFlow({ request, onBack, onDone, onPaid, verb = "Pay" }: FlowProps) {
  const quote = useQuote(request);
  const pay = usePay();
  const approve = useApprove();
  const [result, setResult] = useState<PaymentResult | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const submit = async (locked: Quote) => {
    setFailure(null);
    const approval = await approve({
      title: `${verb} ${request.title}`,
      amount: formatAmount(request.amount.unit, locked.total),
    });
    if (!approval) {
      setAttempt((count) => count + 1);
      return;
    }
    setIsPaying(true);
    pay.mutate(
      { request, quote: locked, approval },
      {
        onSuccess: (paid) => {
          setResult(paid);
          if (paid.status !== "failed") onPaid?.(paid);
        },
        onError: (error) => {
          setFailure(error.message);
          setAttempt((count) => count + 1);
        },
        onSettled: () => setIsPaying(false),
      }
    );
  };

  if (result) {
    return (
      <Receipt
        request={request}
        quote={quote.data ?? null}
        result={result}
        verb={verb}
        onDone={onDone}
        onRetry={() => {
          setResult(null);
          pay.reset();
        }}
      />
    );
  }
  if (isPaying) return <Processing party={request.party} title={request.title} verb={verb} />;

  return (
    <FlowScreen
      onBack={onBack}
      title="Check the details"
      description="Money only moves after you approve it."
      footer={
        <ReviewFooter
          quote={quote.data}
          isLoading={quote.isPending}
          isError={quote.isError}
          quoteError={quote.error?.message ?? null}
          verb={verb}
          unit={request.amount.unit}
          failure={failure}
          slide={SLIDE_TO.has(request.kind) ? attempt : null}
          onRefresh={() => void quote.refetch()}
          onPay={(locked) => void submit(locked)}
        />
      }
    >
      <div className="flex flex-col items-center gap-3 rounded-dialog bg-surface-default px-5 pt-6 pb-5 text-center">
        <PartyMark party={request.party} className="size-14" />
        <div className="flex flex-col gap-0.5">
          <p className="type-body font-medium">{request.title}</p>
          {request.detail && <p className="type-caption text-fg-muted">{request.detail}</p>}
        </div>
        <p className="font-sans text-40 font-light tracking-tighter tabular-nums">
          {formatAmount(request.amount.unit, request.amount.value)}
        </p>
        {isRateLocked(request) && quote.data && <RateLock expiresAt={quote.data.expiresAt} />}
      </div>

      <dl className="flex flex-col rounded-dialog bg-surface-default px-4 py-1">
        {request.rows.map(([label, value]) => (
          <Row key={label} label={label} value={value} />
        ))}
        {quote.data?.toAddress && <Row label="Wallet" value={shortAddress(quote.data.toAddress)} />}
        {quote.data?.arrives && (
          <>
            <Row label="They get" isStrong value={`≈ ${quote.data.arrives.receive}`} />
            <Row label="Usually arrives" value={`In about ${quote.data.arrives.minutes} min`} />
          </>
        )}
        <Row
          label="Fee"
          value={
            quote.data ? (
              quote.data.fee === 0n ? (
                <Badge tone="success" variant="subtle" size="sm">
                  Free
                </Badge>
              ) : (
                formatAmount(request.amount.unit, quote.data.fee)
              )
            ) : (
              <Skeleton className="h-4 w-14" />
            )
          }
        />
        <Row
          label="Total"
          isStrong
          value={
            quote.data ? (
              formatAmount(request.amount.unit, quote.data.total)
            ) : (
              <Skeleton className="h-4 w-20" />
            )
          }
        />
        <Row label="Paid from" value={POCKET[request.pocket]} />
      </dl>
    </FlowScreen>
  );
}

function Row({
  label,
  value,
  isStrong,
}: {
  label: string;
  value: React.ReactNode;
  isStrong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line-subtle py-3.5 last:border-b-0">
      <dt className="shrink-0 type-body-sm text-fg-muted">{label}</dt>
      <dd
        className={
          isStrong
            ? "min-w-0 text-right type-body font-semibold tabular-nums wrap-anywhere"
            : "min-w-0 text-right type-body-sm font-medium tabular-nums wrap-anywhere"
        }
      >
        {value}
      </dd>
    </div>
  );
}

function useSecondsLeft(expiresAt: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return Math.max(0, Math.ceil((expiresAt - now) / 1000));
}

function RateLock({ expiresAt }: { expiresAt: number }) {
  const seconds = useSecondsLeft(expiresAt);
  return seconds > 0 ? (
    <Badge tone="brand" size="sm" icon={<TimerIcon aria-hidden />}>
      Rate locked · 0:{String(seconds).padStart(2, "0")}
    </Badge>
  ) : (
    <Badge tone="warning" size="sm" icon={<TimerIcon aria-hidden />}>
      Rate expired
    </Badge>
  );
}

function ReviewFooter({
  quote,
  isLoading,
  isError,
  quoteError,
  verb,
  unit,
  failure,
  slide,
  onRefresh,
  onPay,
}: {
  quote: Quote | undefined;
  isLoading: boolean;
  isError: boolean;
  quoteError: string | null;
  verb: string;
  unit: PaymentRequest["amount"]["unit"];
  failure: string | null;
  // when set, a slide replaces the button; the number re-keys it after a cancel
  slide: number | null;
  onRefresh: () => void;
  onPay: (quote: Quote) => void;
}) {
  const seconds = useSecondsLeft(quote?.expiresAt ?? 0);
  if (isError) {
    return (
      <>
        <p role="alert" className="text-center type-body-sm text-error-text">
          {quoteError ?? "We couldn't get a price. Check your connection."}
        </p>
        <Button
          size="xl"
          className="w-full"
          iconStart={<RefreshCwIcon aria-hidden />}
          onClick={onRefresh}
        >
          Try again
        </Button>
      </>
    );
  }
  if (quote && seconds === 0) {
    return (
      <Button
        size="xl"
        className="w-full"
        iconStart={<RefreshCwIcon aria-hidden />}
        onClick={onRefresh}
      >
        Get a new rate
      </Button>
    );
  }
  return (
    <>
      {failure && (
        <p role="alert" className="text-center type-body-sm text-error-text">
          {failure}
        </p>
      )}
      {slide !== null && quote ? (
        <SlideToConfirm
          key={slide}
          label={`Slide to ${verb.toLowerCase()} ${formatAmount(unit, quote.total)}`}
          onConfirm={() => onPay(quote)}
        />
      ) : (
        <Button
          size="xl"
          className="w-full"
          isLoading={isLoading}
          iconStart={<LockIcon aria-hidden />}
          onClick={() => quote && onPay(quote)}
        >
          {quote ? `${verb} ${formatAmount(unit, quote.total)}` : "Getting the price…"}
        </Button>
      )}
    </>
  );
}
