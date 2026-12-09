"use client";

import { ArrowDownIcon, PlusIcon, SmartphoneIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ListGroup, RowIcon } from "@/components/ui/list-group";
import { QrCode } from "@/components/ui/qr-code";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { baseUnits } from "@/lib/card-pin";
import { formatKash } from "@/lib/money";
import type { Business, PairCode } from "../api/schema";
import {
  useAddTill,
  useBusiness,
  useNewPairCode,
  useUpdateBusiness,
  useUpdateTill,
  useWithdrawBusiness,
} from "../hooks/use-business";
import { Panel } from "./panel";
import { Failed, Loading } from "./states";

const micro = (wsk: string) => BigInt(baseUnits(wsk));
const time = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

export function BusinessDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const business = useBusiness(id);
  return (
    <FlowScreen title={business.data?.name ?? "Business"} onBack={onBack}>
      {!id ? (
        <Failed title="Business not found" message="Go back and pick one." onRetry={onBack} />
      ) : business.isPending ? (
        <Loading label="Loading the business" />
      ) : business.isError ? (
        <Failed
          title="We couldn't load this business"
          message={business.error.message}
          onRetry={() => void business.refetch()}
        />
      ) : (
        <Overview business={business.data} />
      )}
    </FlowScreen>
  );
}

type Sheet = "add" | "withdraw" | { till: string; code: PairCode } | null;

function Overview({ business }: { business: Business }) {
  const [sheet, setSheet] = useState<Sheet>(null);
  const update = useUpdateBusiness(business.id);
  const updateTill = useUpdateTill();
  const newCode = useNewPairCode();
  const close = () => setSheet(null);
  const showCode = (till: string) =>
    newCode.mutate(till, {
      onSuccess: (code) => setSheet({ till, code }),
      onError: (error) => toast.error("That didn't work", { description: error.message }),
    });

  return (
    <div className="flex flex-col gap-6 pb-4">
      <section className="flex flex-col items-center gap-1 rounded-dialog hero-surface px-5 py-6 text-center text-hero-fg">
        <span className="type-caption text-hero-muted">Ready to withdraw</span>
        <span className="type-display-number tabular-nums">
          {formatKash(micro(business.available))}
        </span>
        <span className="type-caption text-hero-muted">
          Today {formatKash(micro(business.today.amount))} from {business.today.count}{" "}
          {business.today.count === 1 ? "payment" : "payments"}
        </span>
      </section>

      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          iconStart={<ArrowDownIcon aria-hidden />}
          disabled={micro(business.available) === 0n}
          onClick={() => setSheet("withdraw")}
        >
          To Kash
        </Button>
        <Button
          variant="secondary"
          iconStart={<PlusIcon aria-hidden />}
          onClick={() => setSheet("add")}
        >
          Add phone
        </Button>
      </div>

      {business.today.byPurpose.length > 0 && (
        <ListGroup title="Today by purpose">
          {business.today.byPurpose.map((p) => (
            <li key={p.label} className="flex items-center gap-3 px-2.5 py-3">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate type-body font-medium">{p.label}</span>
                <span className="type-caption text-fg-muted">
                  {p.count} {p.count === 1 ? "payment" : "payments"}
                </span>
              </span>
              <span className="type-body font-semibold tabular-nums">
                {formatKash(micro(p.amount))}
              </span>
            </li>
          ))}
        </ListGroup>
      )}

      {business.tills.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-dialog bg-surface-default px-4 py-6 text-center">
          <p className="type-body font-medium">No phones yet</p>
          <p className="max-w-xs type-body-sm text-fg-muted">
            Add a phone for each usher or cashier. They pair it by scanning a code.
          </p>
        </div>
      ) : (
        <ListGroup title="Phones">
          {business.tills.map((till) => (
            <li key={till.id} className="flex items-center gap-3 px-2.5 py-3">
              <RowIcon>
                <SmartphoneIcon aria-hidden className="size-glyph-md" />
              </RowIcon>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate type-body font-medium">{till.label}</span>
                <span className="type-caption text-fg-muted">
                  {!till.active ? "Switched off" : till.paired ? "Paired" : "Waiting to pair"}
                </span>
              </span>
              {!till.paired && till.active && (
                <Button
                  size="sm"
                  variant="secondary"
                  isLoading={newCode.isPending && newCode.variables === till.id}
                  onClick={() => showCode(till.id)}
                >
                  Pair
                </Button>
              )}
              <Switch
                aria-label={`Take payments on ${till.label}`}
                checked={till.active}
                onCheckedChange={(active) =>
                  updateTill.mutate(
                    { tillId: till.id, change: { active } },
                    { onError: (e) => toast.error("That didn't work", { description: e.message }) }
                  )
                }
              />
            </li>
          ))}
        </ListGroup>
      )}

      <ListGroup title="Recent payments">
        {business.payments.length === 0 ? (
          <li className="px-3 py-5 text-center type-body-sm text-fg-muted">
            Taps on your phones will show here.
          </li>
        ) : (
          business.payments.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-2.5 py-3">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate type-body font-medium">{p.purpose}</span>
                <span className="truncate type-caption text-fg-muted">
                  {time.format(new Date(p.at))}
                  {p.till ? ` · ${p.till}` : ""}
                  {p.card ? ` · Card ${p.card.slice(-4)}` : ""}
                </span>
              </span>
              {p.status === "approved" ? (
                <span className="type-body font-semibold tabular-nums">
                  +{formatKash(micro(p.amount))}
                </span>
              ) : (
                <Badge tone="neutral" variant="subtle" size="xs">
                  Declined
                </Badge>
              )}
            </li>
          ))
        )}
      </ListGroup>

      <ListGroup title="Settings">
        <li className="flex items-center gap-3 px-2.5 py-3">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="type-body font-medium">Accepting payments</span>
            <span className="type-caption text-fg-muted">
              {business.purposes.map((p) => p.label).join(", ")}
            </span>
          </span>
          <Switch
            aria-label="Accepting payments"
            checked={business.active}
            onCheckedChange={(active) =>
              update.mutate(
                { active },
                { onError: (e) => toast.error("That didn't work", { description: e.message }) }
              )
            }
          />
        </li>
      </ListGroup>

      <AddTillSheet
        businessId={business.id}
        isOpen={sheet === "add"}
        onClose={close}
        onCode={(till, code) => setSheet({ till, code })}
      />
      <WithdrawSheet business={business} isOpen={sheet === "withdraw"} onClose={close} />
      <PairSheet
        code={typeof sheet === "object" && sheet ? sheet.code : null}
        onClose={close}
        onRefresh={() => typeof sheet === "object" && sheet && showCode(sheet.till)}
      />
    </div>
  );
}

function AddTillSheet({
  businessId,
  isOpen,
  onClose,
  onCode,
}: {
  businessId: string;
  isOpen: boolean;
  onClose: () => void;
  onCode: (till: string, code: PairCode) => void;
}) {
  const add = useAddTill(businessId);
  const [label, setLabel] = useState("");
  return (
    <Panel
      isOpen={isOpen}
      onClose={onClose}
      title="Add a phone"
      description="Name it after who holds it, such as Usher 1 or Front desk."
    >
      <Input
        aria-label="Phone name"
        value={label}
        maxLength={60}
        placeholder="Usher 1"
        onChange={(e) => setLabel(e.target.value)}
      />
      {add.isError && <p className="type-body-sm text-error-text">{add.error.message}</p>}
      <Button
        size="xl"
        disabled={!label.trim()}
        isLoading={add.isPending}
        onClick={() =>
          add.mutate(label.trim(), {
            onSuccess: (code) => {
              setLabel("");
              onCode(code.id, code);
            },
          })
        }
      >
        Add and show pairing code
      </Button>
    </Panel>
  );
}

function PairSheet({
  code,
  onClose,
  onRefresh,
}: {
  code: PairCode | null;
  onClose: () => void;
  onRefresh: () => void;
}) {
  const link =
    code && typeof window !== "undefined"
      ? `${window.location.origin}/business/pair/?code=${code.pairCode}`
      : "";
  return (
    <Panel
      isOpen={code !== null}
      onClose={onClose}
      title="Pair a phone"
      description="On the usher's phone, open Kash and scan this, or type the code under Business. It works once, for 15 minutes."
    >
      {code && (
        <>
          <QrCode value={link} label="Pairing code" className="self-center" />
          <p className="text-center type-heading-3 tracking-widest tabular-nums">{code.pairCode}</p>
          <Button variant="secondary" onClick={onRefresh}>
            New code
          </Button>
        </>
      )}
    </Panel>
  );
}

function WithdrawSheet({
  business,
  isOpen,
  onClose,
}: {
  business: Business;
  isOpen: boolean;
  onClose: () => void;
}) {
  const withdraw = useWithdrawBusiness(business.id);
  const [value, setValue] = useState("");
  const amount = value ? micro(value) : 0n;
  const tooMuch = amount > micro(business.available);
  return (
    <Panel
      isOpen={isOpen}
      onClose={onClose}
      title="Withdraw to Kash"
      description="Business money goes to your own Kash balance."
    >
      <AmountPad
        unit="Kash"
        value={value}
        onChange={setValue}
        maxDigits={7}
        presets={[{ label: "All", value: Number(business.available).toFixed(2) }]}
        error={
          tooMuch ? "That's more than is ready." : withdraw.isError ? withdraw.error.message : null
        }
      />
      <Button
        size="xl"
        disabled={amount === 0n || tooMuch}
        isLoading={withdraw.isPending}
        onClick={() =>
          withdraw.mutate(value, {
            onSuccess: () => {
              toast.success(`${formatKash(amount)} is on its way to Kash`);
              setValue("");
              onClose();
            },
          })
        }
      >
        Withdraw {amount > 0n ? formatKash(amount) : ""}
      </Button>
    </Panel>
  );
}
