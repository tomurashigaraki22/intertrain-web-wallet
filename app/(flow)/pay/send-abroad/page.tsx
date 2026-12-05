"use client";

import { BellIcon, CheckIcon } from "@worldstreet/icons";
import { useRouter } from "next/navigation";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Stagger, StaggerItem } from "@/components/ui/stagger";
import { toast } from "@/components/ui/toast";
import { useStoredFlag } from "@/hooks/use-stored-flag";

const CORRIDORS = [
  { flag: "🇬🇭", country: "Ghana", how: "Bank and mobile money" },
  { flag: "🇰🇪", country: "Kenya", how: "M-Pesa and bank" },
  { flag: "🇿🇦", country: "South Africa", how: "Bank" },
  { flag: "🇬🇧", country: "United Kingdom", how: "Bank" },
  { flag: "🇺🇸", country: "United States", how: "Bank (ACH)" },
  { flag: "🇨🇦", country: "Canada", how: "Bank and Interac" },
];

// Send abroad runs through Centiiv, which isn't connected yet; this says so plainly and takes a sign-up
export default function SendAbroadPage() {
  const router = useRouter();
  const { isOn: isWaiting, setOn: setWaiting } = useStoredFlag("kash.waitlist.send-abroad");

  return (
    <FlowScreen
      onBack={() => router.back()}
      title="Send money abroad"
      description="Pay family, school fees and suppliers in their own currency, straight from Spendable."
      footer={
        isWaiting ? (
          <Button
            variant="secondary"
            size="xl"
            className="w-full"
            iconStart={<CheckIcon aria-hidden />}
            onClick={() => setWaiting(false)}
          >
            We&apos;ll tell you first
          </Button>
        ) : (
          <Button
            size="xl"
            className="w-full"
            iconStart={<BellIcon aria-hidden />}
            onClick={() => {
              setWaiting(true);
              toast.success("You're on the list", {
                description: "We'll notify you the day it opens.",
              });
            }}
          >
            Notify me when it opens
          </Button>
        )
      }
    >
      <div className="hero-surface flex flex-col gap-2 rounded-dialog px-5 py-5 text-hero-fg">
        <Badge tone="brand" variant="filled" size="sm" className="w-fit">
          Coming soon
        </Badge>
        <p className="type-heading-3">Arrives in minutes, at the rate you see</p>
        <p className="type-body-sm text-hero-muted">
          You&apos;ll see the exchange rate and fee before you approve, like every payment on Kash.
        </p>
      </div>
      <section aria-labelledby="corridors" className="flex flex-col gap-2">
        <h2 id="corridors" className="px-1 type-label text-fg-secondary">
          First countries
        </h2>
        <Stagger as="ul" className="flex flex-col rounded-dialog bg-surface-default p-1.5">
          {CORRIDORS.map((corridor) => (
            <StaggerItem
              as="li"
              key={corridor.country}
              className="flex items-center gap-3 rounded-card px-2.5 py-3"
            >
              <span
                aria-hidden
                className="grid size-10 place-items-center rounded-pill bg-surface-elevated text-20"
              >
                {corridor.flag}
              </span>
              <span className="flex flex-col">
                <span className="type-body font-medium">{corridor.country}</span>
                <span className="type-caption text-fg-muted">{corridor.how}</span>
              </span>
            </StaggerItem>
          ))}
        </Stagger>
      </section>
    </FlowScreen>
  );
}
