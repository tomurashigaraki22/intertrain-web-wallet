import { BankIcon, CopyIcon, InfoIcon, ShareIcon } from "@worldstreet/icons";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import type { DepositAccount } from "../api/schema";
import { copyText, shareText } from "./copy";

function CopyRow({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line-subtle py-3.5 last:border-b-0">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="type-caption text-fg-muted">{label}</span>
        {children}
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Copy ${label.toLowerCase()}`}
        onClick={() => copyText(label, value)}
      >
        <CopyIcon aria-hidden />
      </Button>
    </div>
  );
}

// the Finance frame's bank account card: number first and biggest, every line copyable
export function AccountCard({
  account,
  kobo,
  shareTitle,
}: {
  account: DepositAccount;
  kobo: bigint;
  shareTitle: string;
}) {
  const details = [account.bankName, account.accountNumber, account.accountName]
    .filter(Boolean)
    .join("\n");
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-dialog bg-surface-default px-4 py-1">
        <div className="flex items-center justify-between gap-3 border-b border-line-subtle py-4">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="flex items-center gap-2 type-caption text-fg-muted">
              Account number
              <Badge variant="outline" size="xs">
                🇳🇬 NGN
              </Badge>
            </span>
            <span className="font-sans text-32 font-normal tracking-wide tabular-nums">
              {account.accountNumber}
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Copy account number"
            onClick={() => copyText("Account number", account.accountNumber)}
          >
            <CopyIcon aria-hidden />
          </Button>
        </div>
        {account.accountName && (
          <CopyRow label="Account name" value={account.accountName}>
            <span className="truncate type-body font-medium">{account.accountName}</span>
          </CopyRow>
        )}
        <div className="flex items-center gap-3 py-3.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-pill bg-brand-bg-subtle text-brand-text">
            <BankIcon aria-hidden className="size-glyph-sm" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="type-caption text-fg-muted">Bank</span>
            <span className="type-body font-medium">{account.bankName}</span>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="lg"
          className="flex-1"
          iconStart={<CopyIcon aria-hidden />}
          onClick={() => copyText("Account details", details)}
        >
          Copy details
        </Button>
        <Button
          variant="secondary"
          size="icon-lg"
          aria-label="Share account details"
          onClick={() => shareText(shareTitle, `Send ${formatMoney("NGN", kobo)} to:\n${details}`)}
        >
          <ShareIcon aria-hidden />
        </Button>
      </div>

      <p className="flex items-start gap-1.5 px-1 type-caption text-fg-muted">
        <InfoIcon aria-hidden className="mt-px size-glyph-sm shrink-0" />
        Send exactly {formatMoney("NGN", kobo)} in one transfer from an account in your name. The
        account stops working after this payment.
      </p>
    </div>
  );
}
