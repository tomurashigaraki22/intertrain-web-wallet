"use client";

import { CardIcon, HomeIcon, PayIcon, ScanToPayIcon, SendIcon, UserIcon } from "@worldstreet/icons";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { HomeActions, HomeGreeting } from "@/features/account";
import { useUnreadCount } from "@/features/notifications";
import { useGoBack } from "@/hooks/use-go-back";
import { AppShell, type AppNavItem } from "@/components/patterns/app-shell-01/app-shell";
import { GroupLogo } from "@/components/ui/group-logo";
import { KashMark } from "@/components/ui/kash-mark";
import { Dock } from "./dock";

const TABS = [
  { id: "/", label: "Home", icon: HomeIcon },
  { id: "/pay/", label: "Pay", icon: PayIcon },
  { id: "/send/", label: "Send", icon: SendIcon },
  { id: "/send/scan/", label: "Scan", icon: ScanToPayIcon },
  { id: "/cards/", label: "Cards", icon: CardIcon },
  { id: "/me/", label: "Me", icon: UserIcon },
] satisfies AppNavItem[];

const TITLES: Record<string, string> = {
  "/pay/": "Pay",
  "/send/": "Send",
  "/cards/": "Cards",
  "/me/": "Me",
  "/activity/": "Activity",
};

function withSlash(path: string) {
  return path.endsWith("/") ? path : `${path}/`;
}

export function AppFrame({ children }: { children: ReactNode }) {
  const path = withSlash(usePathname());
  const router = useRouter();
  const goBack = useGoBack();
  const unread = useUnreadCount();
  const isHome = path === "/";
  const isTab = TABS.some((tab) => tab.id === path);

  return (
    <>
      <a
        href="#content"
        className="sr-only z-skip rounded-pill bg-inverse-solid px-4 py-2 type-label text-inverse-on-solid focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <AppShell
        brand="Kash"
        logo={<KashMark className="size-control-sm shrink-0 text-fg" />}
        railFooter={<GroupLogo className="h-6 text-fg-muted" />}
        title={isHome ? <HomeGreeting /> : (TITLES[path] ?? "")}
        items={TABS}
        value={path}
        onValueChange={(href) => router.push(href)}
        onBack={isTab ? undefined : goBack}
        actions={isHome ? <HomeActions unread={unread} /> : undefined}
        dock={<Dock path={path} />}
      >
        {children}
      </AppShell>
    </>
  );
}
