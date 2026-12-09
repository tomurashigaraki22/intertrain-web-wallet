"use client";

import { AtSignIcon, ScanQrCodeIcon } from "@worldstreet/icons";
import Link from "next/link";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { MyTags } from "./my-tags";

const WAYS = [
  {
    title: "Scan the church code",
    detail: "Point your camera at the QR code",
    icon: ScanQrCodeIcon,
    href: "/send/scan/",
  },
  {
    title: "Type the church tag",
    detail: "Like @grace-church",
    icon: AtSignIcon,
    href: "/send/username/",
  },
];

// giving at church: scan or type its tag, and for a church, the codes members scan
export function OfferingHub({ onBack }: { onBack: () => void }) {
  return (
    <FlowScreen
      onBack={onBack}
      title="Give an Offering"
      description="Pay your church from Spend or Kash. Free and instant."
    >
      <ul className="grid grid-cols-2 gap-3">
        {WAYS.map((way) => {
          const Icon = way.icon;
          return (
            <li key={way.title}>
              <Link
                href={way.href}
                className="press flex h-full flex-col gap-6 rounded-dialog bg-surface-default p-4 transition-[background-color,scale] hover:bg-surface-hover"
              >
                <span className="grid size-11 place-items-center rounded-pill bg-surface-elevated text-fg shadow-raised">
                  <Icon aria-hidden className="size-icon-sm" />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="type-body font-medium">{way.title}</span>
                  <span className="type-caption text-fg-muted">{way.detail}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <MyTags />
    </FlowScreen>
  );
}
