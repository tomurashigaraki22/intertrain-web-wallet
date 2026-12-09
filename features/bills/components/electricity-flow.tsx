"use client";

import { ArrowRightIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { DISCO_NAME } from "../api/utilities/fixtures";
import {
  METER_NUMBER,
  discos,
  type Disco,
  type MeterCustomer,
  type MeterType,
} from "../api/utilities/schema";
import { useMeterCustomer } from "../hooks/use-utilities";
import { CustomerCheck, PayeeChip, ProviderGrid } from "./utility-parts";

const MIN_KOBO = 100_000n;
const MAX_KOBO = 50_000_000n;
const PRESETS = [2_000, 5_000, 10_000, 20_000, 30_000, 50_000].map((naira) => ({
  label: `₦${naira.toLocaleString("en-NG")}`,
  value: String(naira),
}));

export type ElectricityOrder = {
  disco: Disco;
  meterType: MeterType;
  meterNumber: string;
  customer: MeterCustomer;
  kobo: bigint;
};

type Meter = Omit<ElectricityOrder, "kobo">;

export function ElectricityFlow({
  availableKobo,
  onExit,
  onReview,
}: {
  availableKobo: bigint | null;
  onExit: () => void;
  onReview: (order: ElectricityOrder) => void;
}) {
  const [meter, setMeter] = useState<Meter | null>(null);
  const [isOnAmount, setIsOnAmount] = useState(false);

  if (isOnAmount && meter) {
    return (
      <AmountStep
        meter={meter}
        availableKobo={availableKobo}
        onBack={() => setIsOnAmount(false)}
        onReview={onReview}
      />
    );
  }
  return (
    <MeterStep
      initial={meter}
      onBack={onExit}
      onNext={(next) => {
        setMeter(next);
        setIsOnAmount(true);
      }}
    />
  );
}

function MeterStep({
  initial,
  onBack,
  onNext,
}: {
  initial: Meter | null;
  onBack: () => void;
  onNext: (meter: Meter) => void;
}) {
  const [disco, setDisco] = useState<Disco | null>(initial?.disco ?? null);
  const [meterType, setMeterType] = useState<MeterType>(initial?.meterType ?? "prepaid");
  const [meterNumber, setMeterNumber] = useState(initial?.meterNumber ?? "");
  const [hasTried, setHasTried] = useState(false);
  const customer = useMeterCustomer(disco, meterType, meterNumber);
  const isComplete = METER_NUMBER.test(meterNumber);

  const fieldError = !hasTried
    ? null
    : !disco
      ? "Choose your electricity company."
      : !isComplete
        ? "Meter numbers have 11 to 13 digits."
        : null;

  const next = () => {
    setHasTried(true);
    if (disco && customer.data) {
      onNext({ disco, meterType, meterNumber, customer: customer.data });
    }
  };

  return (
    <FlowScreen
      step={1}
      steps={3}
      onBack={onBack}
      title="Pay for electricity"
      description="Prepaid tokens arrive on your receipt in seconds."
      footer={
        <Button
          size="xl"
          className="w-full"
          iconEnd={<ArrowRightIcon aria-hidden />}
          isLoading={customer.isFetching}
          onClick={next}
        >
          Continue
        </Button>
      }
    >
      <ProviderGrid
        label="Electricity company"
        options={discos.map((id) => ({ id, name: DISCO_NAME[id].name.replace(" Electric", "") }))}
        value={disco}
        onChange={(id) => {
          setDisco(id);
          setHasTried(false);
        }}
        columns={4}
        hasError={hasTried && !disco}
      />
      {disco && <p className="-mt-4 type-caption text-fg-muted">{DISCO_NAME[disco].area}</p>}

      <div className="flex flex-col gap-5">
        <div
          role="radiogroup"
          aria-label="Meter type"
          className="grid grid-cols-2 gap-1 rounded-pill bg-surface-default p-1"
        >
          {(["prepaid", "postpaid"] as const).map((option) => (
            <button
              key={option}
              role="radio"
              type="button"
              aria-checked={option === meterType}
              onClick={() => setMeterType(option)}
              className={cn(
                "h-10 cursor-pointer rounded-pill type-label-sm transition-[background-color,color]",
                option === meterType
                  ? "bg-surface-elevated text-fg shadow-raised"
                  : "text-fg-muted hover:text-fg"
              )}
            >
              {option === "prepaid" ? "Prepaid" : "Postpaid"}
            </button>
          ))}
        </div>

        <label className="flex flex-col gap-2">
          <span className="type-label text-fg-secondary">Meter number</span>
          <Input
            inputMode="numeric"
            autoComplete="off"
            placeholder="11 to 13 digits"
            value={meterNumber}
            onChange={(event) => {
              setMeterNumber(event.target.value.replace(/\D/g, "").slice(0, 13));
              setHasTried(false);
            }}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby="meter-check"
            className="h-control-lg font-sans fs-18 tracking-widest tabular-nums"
          />
        </label>

        <CustomerCheck
          id="meter-check"
          isChecking={customer.isFetching}
          error={fieldError ?? (customer.isError ? customer.error.message : null)}
          name={customer.data && isComplete && disco ? customer.data.name : null}
          lines={
            customer.data
              ? [
                  customer.data.address,
                  customer.data.owedKobo > 0n
                    ? `Owes ${formatMoney("NGN", customer.data.owedKobo)}`
                    : null,
                ].filter(Boolean)
              : []
          }
          hint="We check the meter with your electricity company before you pay."
        />
      </div>
    </FlowScreen>
  );
}

function AmountStep({
  meter,
  availableKobo,
  onBack,
  onReview,
}: {
  meter: Meter;
  availableKobo: bigint | null;
  onBack: () => void;
  onReview: (order: ElectricityOrder) => void;
}) {
  const owed = meter.customer.owedKobo;
  const [value, setValue] = useState(owed > 0n ? String(owed / 100n) : "");
  const [error, setError] = useState<string | null>(null);
  const kobo = value ? BigInt(Math.round(Number(value) * 100)) : 0n;

  const submit = () => {
    if (kobo < MIN_KOBO)
      return setError(`The smallest payment is ${formatMoney("NGN", MIN_KOBO)}.`);
    if (kobo > MAX_KOBO) return setError(`The most at once is ${formatMoney("NGN", MAX_KOBO)}.`);
    if (availableKobo !== null && kobo > availableKobo) {
      return setError("That's more than your Spend balance.");
    }
    onReview({ ...meter, kobo });
  };

  return (
    <FlowScreen
      step={2}
      steps={3}
      onBack={onBack}
      title="How much electricity?"
      footer={
        <Button
          size="xl"
          className="w-full"
          iconEnd={<ArrowRightIcon aria-hidden />}
          onClick={submit}
        >
          Review
        </Button>
      }
    >
      <div className="-mt-4 flex flex-col items-center gap-2">
        <PayeeChip
          brand={meter.disco}
          label={`${meter.customer.name} · ${meter.meterNumber}`}
          onChange={onBack}
        />
        <Badge size="xs" variant="subtle">
          {meter.meterType === "prepaid" ? "Prepaid" : "Postpaid"}
        </Badge>
      </div>
      <AmountPad
        symbol="₦"
        value={value}
        decimals={0}
        maxDigits={6}
        onChange={(next) => {
          setValue(next);
          setError(null);
        }}
        presets={PRESETS}
        error={error}
        hint={
          owed > 0n ? (
            <span className="text-fg-muted">
              You owe{" "}
              <span className="font-medium text-fg tabular-nums">{formatMoney("NGN", owed)}</span>
            </span>
          ) : availableKobo === null ? null : (
            <span className="text-fg-muted">
              Spend balance{" "}
              <span className="font-medium text-fg tabular-nums">
                {formatMoney("NGN", availableKobo)}
              </span>
            </span>
          )
        }
      />
    </FlowScreen>
  );
}

export function electricityRequest(order: ElectricityOrder) {
  const company = DISCO_NAME[order.disco].name;
  return {
    kind: "electricity" as const,
    pocket: "spendable" as const,
    title: company,
    detail: `${order.meterType === "prepaid" ? "Prepaid" : "Postpaid"} meter ${order.meterNumber.slice(0, 4)} *** ${order.meterNumber.slice(-4)}`,
    party: { type: "brand" as const, id: order.disco },
    amount: { unit: "kobo" as const, value: order.kobo },
    rows: [
      ["Customer", order.customer.name],
      ["Meter number", order.meterNumber],
      ["Meter type", order.meterType === "prepaid" ? "Prepaid" : "Postpaid"],
      ["Address", order.customer.address],
    ].filter(([, value]) => value !== "") as [string, string][],
    target: {
      kind: "bill" as const,
      category: "electricity" as const,
      ...order.customer.bill,
      customer: order.meterNumber,
    },
  };
}
