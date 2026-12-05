"use client";

import { CopyIcon } from "@worldstreet/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useAccount } from "../hooks/use-account";

export function ProfileSummary() {
  const { data: account, status } = useAccount();

  if (status !== "success") {
    return (
      <div className="flex items-center gap-4" role="status">
        <Skeleton className="size-16 rounded-pill" />
        <span className="flex flex-col gap-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-20" />
        </span>
        <span className="sr-only">Loading your profile</span>
      </div>
    );
  }

  const handle = `@${account.username}`;
  return (
    <div className="flex items-center gap-4">
      <UserAvatar seed={account.username} photoUrl={account.avatarUrl} className="size-16" />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="truncate type-heading-3">
          {account.firstName} {account.lastName}
        </p>
        <button
          type="button"
          onClick={() =>
            navigator.clipboard
              .writeText(handle)
              .then(() => toast.success("Username copied"))
              .catch(() => toast.error("Couldn't copy. Long-press the name instead."))
          }
          className="press flex w-fit cursor-pointer items-center gap-1.5 type-body-sm text-fg-muted transition-[color,scale] hover:text-fg"
        >
          {handle}
          <CopyIcon aria-hidden className="size-glyph-xs" />
          <span className="sr-only">Copy username</span>
        </button>
      </div>
    </div>
  );
}
