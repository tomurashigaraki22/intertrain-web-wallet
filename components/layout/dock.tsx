"use client";

import {
  CardIcon,
  HomeIcon,
  PayIcon,
  ScanToPayIcon,
  SendIcon,
  UserIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import { LayoutGroup, MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { useIsScrollingDown } from "@/hooks/use-is-scrolling-down";
import { cn } from "@/lib/utils";

type DockItem = { href: string; label: string; icon: WorldStreetIcon };

const DOCK_ITEMS: DockItem[] = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/pay/", label: "Pay", icon: PayIcon },
  { href: "/send/scan/", label: "Scan", icon: ScanToPayIcon },
  { href: "/cards/", label: "Cards", icon: CardIcon },
  { href: "/me/", label: "Me", icon: UserIcon },
];

const SEND_HREF = "/send/";

const spring = { type: "spring", visualDuration: 0.38, bounce: 0.18 } as const;

function tap() {
  if ("vibrate" in navigator) navigator.vibrate(8);
}

function DockTab({ item, isActive }: { item: DockItem; isActive: boolean }) {
  const Icon = item.icon;
  return (
    <motion.li layout transition={spring} className="relative">
      <Link
        href={item.href}
        onClick={tap}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "press relative flex h-12 min-w-12 cursor-pointer items-center justify-center gap-2 rounded-pill px-3.5 transition-[color,scale]",
          isActive ? "text-inverse-on-solid" : "text-fg-secondary hover:text-fg"
        )}
      >
        {isActive && (
          <motion.span
            layoutId="dock-pill"
            transition={spring}
            className="absolute inset-0 rounded-pill bg-inverse-solid"
          />
        )}
        <motion.span
          key={String(isActive)}
          className="relative"
          initial={isActive ? { scale: 0.86 } : false}
          animate={{ scale: [0.86, 1.06, 1] }}
          transition={{ duration: 0.3 }}
        >
          <Icon aria-hidden data-filled={isActive} className="size-icon-md" />
        </motion.span>
        <span className={cn("relative type-label", isActive ? "" : "sr-only")}>{item.label}</span>
      </Link>
    </motion.li>
  );
}

export function Dock({ path }: { path: string }) {
  const isScrollingDown = useIsScrollingDown();
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);
  const isCollapsed = isScrollingDown && !isPinnedOpen;
  const active = DOCK_ITEMS.find((item) => item.href === path);
  const visible = isCollapsed && active ? [active] : DOCK_ITEMS;

  return (
    <MotionConfig reducedMotion="user">
      <nav
        aria-label="Main"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-header flex items-end gap-2 px-4 pb-[max(env(safe-area-inset-bottom),0.5rem)] md:hidden"
        onPointerLeave={() => setIsPinnedOpen(false)}
      >
        <LayoutGroup>
          <motion.ul
            layout
            transition={spring}
            className="glass pointer-events-auto flex h-15 items-center gap-1 rounded-pill p-1.5"
            onClick={() => isCollapsed && setIsPinnedOpen(true)}
          >
            {visible.map((item) => (
              <DockTab key={item.href} item={item} isActive={item.href === path} />
            ))}
          </motion.ul>
        </LayoutGroup>
        <Link
          href={SEND_HREF}
          onClick={tap}
          aria-label="Send money"
          aria-current={path === SEND_HREF ? "page" : undefined}
          className={cn(
            "press glass pointer-events-auto ml-auto grid size-15 shrink-0 cursor-pointer place-items-center rounded-pill transition-[scale,color]",
            path === SEND_HREF ? "text-brand-text" : "text-fg"
          )}
        >
          <SendIcon aria-hidden data-filled={path === SEND_HREF} className="size-icon-md" />
        </Link>
      </nav>
    </MotionConfig>
  );
}
