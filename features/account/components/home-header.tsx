"use client";

import { BellIcon, HeadsetIcon, ScanIcon } from "@worldstreet/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { UserAvatar } from "@/components/ui/user-avatar";
import { notReadyMessage } from "@/lib/not-ready";
import { useAccount } from "../hooks/use-account";
import { ScanSheet } from "./scan-sheet";

function comingSoon(feature: string) {
  const { title, description } = notReadyMessage(feature);
  toast.info(title, { description });
}

export function HomeGreeting() {
  const { data: account, status } = useAccount();

  if (status === "pending") {
    return (
      <span className="flex items-center gap-stack-sm">
        <Skeleton className="size-avatar-md rounded-pill" />
        <Skeleton className="h-5 w-28" />
        <span className="sr-only">Loading your profile</span>
      </span>
    );
  }

  const firstName = account?.firstName;
  return (
    <span className="flex min-w-0 items-center gap-stack-sm">
      {account ? (
        <UserAvatar
          seed={account.avatarSeed}
          photoUrl={account.avatarUrl}
          className="size-avatar-md shrink-0"
        />
      ) : (
        <span aria-hidden className="size-avatar-md shrink-0 rounded-pill bg-surface-strong" />
      )}
      <span className="truncate">{firstName ? `Hi, ${firstName}` : "Hi there"}</span>
    </span>
  );
}

export function HomeActions() {
  const { data: account } = useAccount();
  const unread = account?.unreadNotifications ?? 0;
  const [isScanning, setIsScanning] = useState(false);

  return (
    <span className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Scan to send or receive"
        className="rounded-pill"
        onClick={() => setIsScanning(true)}
      >
        <ScanIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Help and support"
        className="rounded-pill"
        onClick={() => comingSoon("Help and support")}
      >
        <HeadsetIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        className="relative rounded-pill"
        onClick={() => comingSoon("Notifications")}
      >
        <BellIcon />
        {unread > 0 && (
          <span aria-hidden className="absolute top-2 right-2 size-2 rounded-pill bg-error-solid" />
        )}
      </Button>
      {account && (
        <ScanSheet
          isOpen={isScanning}
          onOpenChange={setIsScanning}
          username={account.username}
          avatarSeed={account.avatarSeed}
        />
      )}
    </span>
  );
}
