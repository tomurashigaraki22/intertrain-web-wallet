"use client";

import {
  AlertTriangleIcon,
  BookOpenIcon,
  CheckIcon,
  FingerprintIcon,
  HeadsetIcon,
  KeyIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import { useState } from "react";
import { CurrencySheet } from "@/components/ui/currency-sheet";
import { Badge } from "@/components/ui/badge";
import { ListGroup, ListRow, RowIcon } from "@/components/ui/list-group";
import { toast } from "@/components/ui/toast";
import { useDisplayCurrency } from "@/hooks/use-display-currency";
import { currencyOf } from "@/lib/currency";
import { notReadyMessage } from "@/lib/not-ready";
import { Appearance } from "./appearance";

function comingSoon(what: string) {
  const { title, description } = notReadyMessage(what);
  toast.info(title, { description });
}

function Icon({ icon: Glyph }: { icon: WorldStreetIcon }) {
  return (
    <RowIcon>
      <Glyph aria-hidden className="size-icon-sm" />
    </RowIcon>
  );
}

export function SettingsList({ isBackedUp }: { isBackedUp: boolean }) {
  const { currency, setCurrency } = useDisplayCurrency();
  const [isPickingCurrency, setIsPickingCurrency] = useState(false);
  const { flag, name } = currencyOf(currency);

  return (
    <div className="flex flex-col gap-6">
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
          onSelect={() => setIsPickingCurrency(true)}
        />
        <Appearance />
      </ListGroup>

      <ListGroup title="Security">
        <ListRow
          title="Passkey"
          detail="Unlock with Face ID or fingerprint"
          leading={<Icon icon={FingerprintIcon} />}
          onSelect={() => comingSoon("Passkey")}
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

      <ListGroup title="Help">
        <ListRow
          title="Help and support"
          detail="Chat with us any time"
          leading={<Icon icon={HeadsetIcon} />}
          onSelect={() => comingSoon("Help and support")}
        />
        <ListRow
          title="See the intro again"
          leading={<Icon icon={BookOpenIcon} />}
          href="/welcome/"
        />
      </ListGroup>

      <p className="px-1 type-caption text-fg-muted">
        Kash Wallet · Built with the{" "}
        <a
          href="https://worldstreet-ds.vercel.app"
          target="_blank"
          rel="noreferrer"
          className="text-fg-secondary underline underline-offset-4 hover:text-fg"
        >
          WorldStreet design system
        </a>
      </p>

      <CurrencySheet
        isOpen={isPickingCurrency}
        onOpenChange={setIsPickingCurrency}
        value={currency}
        onChange={setCurrency}
      />
    </div>
  );
}
