"use client";

import {
  AlertTriangleIcon,
  BankTransferIcon,
  BellIcon,
  BookOpenIcon,
  CheckIcon,
  FileTextIcon,
  GaugeIcon,
  GiftIcon,
  HeadsetIcon,
  InfoIcon,
  KeyIcon,
  LanguagesIcon,
  MessageCircleIcon,
  QrCodeIcon,
  ScaleIcon,
  ScamAlertIcon,
  ShieldCheckIcon,
  StoreIcon,
  UserIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { CurrencySheet } from "@/components/ui/currency-sheet";
import { KashMark } from "@/components/ui/kash-mark";
import { ListGroup, ListRow, RowIcon } from "@/components/ui/list-group";
import { toast } from "@/components/ui/toast";
import { useDisplayCurrency } from "@/hooks/use-display-currency";
import { currencyOf } from "@/lib/currency";
import pkg from "@/package.json";
import { Appearance } from "./appearance";
import { InviteSheet } from "./invite-sheet";
import { LimitsSheet } from "./limits-sheet";
import { LanguageSheet } from "./language-sheet";
import { NotificationsSheet } from "./notifications-sheet";
import { LANGUAGES, useSupportLanguage } from "../hooks/use-support-language";

type Sheet = "currency" | "invite" | "language" | "limits" | "notifications" | null;

function Icon({ icon: Glyph, tone }: { icon: WorldStreetIcon; tone?: "danger" }) {
  return (
    <RowIcon>
      <Glyph
        aria-hidden
        className={tone === "danger" ? "size-icon-sm text-error-text" : "size-icon-sm"}
      />
    </RowIcon>
  );
}

const QUICK: { label: string; icon: WorldStreetIcon; href?: string; sheet?: Sheet }[] = [
  { label: "My code", icon: QrCodeIcon, href: "/receive/" },
  { label: "Invite", icon: GiftIcon, sheet: "invite" },
  { label: "Statements", icon: FileTextIcon, href: "/activity/" },
  { label: "Limits", icon: GaugeIcon, sheet: "limits" },
];

export function SettingsList({
  username,
  isBackedUp,
  hasPasskey,
  onEditProfile,
}: {
  username: string;
  isBackedUp: boolean;
  hasPasskey: boolean;
  onEditProfile: () => void;
}) {
  const { currency, setCurrency } = useDisplayCurrency();
  const [sheet, setSheet] = useState<Sheet>(null);
  const { language } = useSupportLanguage();
  const languageName = LANGUAGES.find((option) => option.id === language)?.native ?? "English";
  const { flag, name } = currencyOf(currency);
  const close = (open: boolean) => !open && setSheet(null);

  return (
    <div className="flex flex-col gap-7">
      <ul aria-label="Shortcuts" className="grid grid-cols-4 gap-2">
        {QUICK.map(({ label, icon: Glyph, href, sheet: target }) => {
          const body = (
            <>
              <span className="grid size-12 place-items-center rounded-card bg-surface-default text-fg transition-[background-color] group-hover:bg-surface-hover">
                <Glyph aria-hidden className="size-icon-sm" />
              </span>
              <span className="type-caption font-medium">{label}</span>
            </>
          );
          const className =
            "press group flex w-full cursor-pointer flex-col items-center gap-2 text-center transition-[scale]";
          return (
            <li key={label}>
              {href ? (
                <Link href={href} className={className}>
                  {body}
                </Link>
              ) : (
                <button
                  type="button"
                  className={className}
                  onClick={() => setSheet(target ?? null)}
                >
                  {body}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <ListGroup title="Account">
        <ListRow
          title="Personal details"
          detail="Name and avatar"
          leading={<Icon icon={UserIcon} />}
          onSelect={onEditProfile}
        />
        <ListRow
          title="Saved recipients"
          detail="People and banks you pay often"
          leading={<Icon icon={BankTransferIcon} />}
          href="/pay/transfer/"
        />
        <ListRow
          title="Business"
          detail="Take card taps at your shop or church"
          leading={<Icon icon={StoreIcon} />}
          href="/business/"
        />
        <ListRow
          title="Statements and receipts"
          detail="Every payment, ready to share"
          leading={<Icon icon={FileTextIcon} />}
          href="/activity/"
        />
      </ListGroup>

      <ListGroup title="Security">
        <ListRow
          title="Security centre"
          detail={hasPasskey ? "Passkey on · PIN · Lock Kash" : "PIN · Turn on passkey · Lock Kash"}
          leading={<Icon icon={ShieldCheckIcon} />}
          href="/security/"
        />
        <ListRow
          title="Recovery phrase"
          leading={<Icon icon={KeyIcon} />}
          badge={
            isBackedUp ? (
              <Badge tone="success" size="sm" variant="subtle" icon={<CheckIcon aria-hidden />}>
                Backed up
              </Badge>
            ) : (
              <Badge tone="warning" size="sm" icon={<AlertTriangleIcon aria-hidden />}>
                Not backed up
              </Badge>
            )
          }
          href="/backup/"
        />
      </ListGroup>

      <ListGroup title="Preferences">
        <ListRow
          title="Display currency"
          detail={`${name} (${currency})`}
          leading={
            <RowIcon>
              <span aria-hidden className="text-20">
                {flag}
              </span>
            </RowIcon>
          }
          onSelect={() => setSheet("currency")}
        />
        <Appearance />
        <ListRow
          title="Notifications"
          detail="Money in, payments, card and security"
          leading={<Icon icon={BellIcon} />}
          onSelect={() => setSheet("notifications")}
        />
        <ListRow
          title="Language"
          detail={`${languageName} for support and messages`}
          leading={<Icon icon={LanguagesIcon} />}
          onSelect={() => setSheet("language")}
        />
      </ListGroup>

      <ListGroup title="Support">
        <ListRow
          title="Help centre"
          detail="Answers to common questions"
          leading={<Icon icon={HeadsetIcon} />}
          href="/help/"
        />
        <ListRow
          title="Chat with us"
          detail="A real person, any time"
          leading={<Icon icon={MessageCircleIcon} />}
          href="/help/chat/"
        />
        <ListRow
          title="Report a scam"
          detail="Someone asked for your PIN or words?"
          leading={<Icon icon={ScamAlertIcon} tone="danger" />}
          href="/help/"
        />
      </ListGroup>

      <ListGroup title="About">
        <ListRow title="Terms and privacy" leading={<Icon icon={ScaleIcon} />} href="/legal/" />
        <ListRow
          title="See the intro again"
          leading={<Icon icon={BookOpenIcon} />}
          href="/welcome/"
        />
        <ListRow
          title="Version"
          leading={<Icon icon={InfoIcon} />}
          trailing={<span className="type-body-sm text-fg-muted tabular-nums">{pkg.version}</span>}
          onSelect={() => toast.info("You're on the latest version")}
        />
      </ListGroup>

      <footer className="flex flex-col items-center gap-2 pt-2 pb-4 text-center text-fg-muted">
        <KashMark className="size-6" />
        <p className="type-caption">
          © {new Date().getFullYear()} Kash Wallet. All rights reserved.
        </p>
      </footer>

      <CurrencySheet
        isOpen={sheet === "currency"}
        onOpenChange={close}
        value={currency}
        onChange={setCurrency}
      />
      <InviteSheet username={username} isOpen={sheet === "invite"} onOpenChange={close} />
      <LimitsSheet isOpen={sheet === "limits"} onOpenChange={close} />
      <NotificationsSheet isOpen={sheet === "notifications"} onOpenChange={close} />
      <LanguageSheet isOpen={sheet === "language"} onOpenChange={close} />
    </div>
  );
}
