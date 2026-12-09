import { ContactlessIcon, SettingsIcon } from "@worldstreet/icons";
import { Button } from "@/components/ui/button";
import { NFC_SETTINGS_URL, openNfcSettings, type TapRefused } from "@/lib/card-tap";

const copy = {
  nfc_off: {
    title: "Turn on NFC",
    body: "Kash needs NFC to read the card. Turn it on, come back and try again.",
  },
  blocked: {
    title: "Allow NFC for Kash",
    body: "Chrome is blocking NFC for Kash. In Chrome, open Settings, Site settings, NFC devices and allow Kash.",
  },
  refused: {
    title: "Couldn't start the card reader",
    body: "Close Kash fully, open it again and try again. If it still fails, open Kash in Chrome instead of the installed app.",
  },
  unsupported: {
    title: "This phone can't read cards",
    body: "Use an Android phone with NFC.",
  },
} as const;

// shown when the phone refuses a card read; the browser's own words help support see why
export function TapRefusedPrompt({
  refusal,
  onRetry,
}: {
  refusal: TapRefused;
  onRetry: () => void;
}) {
  const { title, body } = copy[refusal.reason];
  return (
    <div role="alert" className="flex flex-col gap-4 rounded-dialog bg-surface-default p-4">
      <div className="flex gap-3">
        <ContactlessIcon aria-hidden className="mt-0.5 size-icon-sm shrink-0 text-fg" />
        <div className="flex flex-col gap-1">
          <p className="type-body font-medium">{title}</p>
          <p className="type-body-sm text-fg-secondary">{body}</p>
          {refusal.detail && (
            <p className="type-caption break-words text-fg-muted">Phone said: {refusal.detail}</p>
          )}
        </div>
      </div>
      <div className={refusal.reason === "nfc_off" ? "grid grid-cols-2 gap-2" : "grid gap-2"}>
        {refusal.reason === "nfc_off" && (
          <Button asChild variant="secondary" size="lg" iconStart={<SettingsIcon aria-hidden />}>
            <a
              href={NFC_SETTINGS_URL}
              onClick={(event) => {
                if (openNfcSettings()) event.preventDefault();
              }}
            >
              NFC settings
            </a>
          </Button>
        )}
        <Button size="lg" onClick={onRetry}>
          Try again
        </Button>
      </div>
    </div>
  );
}
