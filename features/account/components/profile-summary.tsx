"use client";

import { CopyIcon, PencilIcon } from "@worldstreet/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useAccount } from "../hooks/use-account";
import { EditProfileSheet } from "./edit-profile-sheet";

export function ProfileSummary({
  isEditing: controlled,
  onEditingChange,
}: {
  isEditing?: boolean;
  onEditingChange?: (isEditing: boolean) => void;
} = {}) {
  const { data: account, status } = useAccount();
  const [own, setOwn] = useState(false);
  const isEditing = controlled ?? own;
  const setIsEditing = onEditingChange ?? setOwn;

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
      <button
        type="button"
        aria-label="Edit profile"
        onClick={() => setIsEditing(true)}
        className="press relative shrink-0 cursor-pointer rounded-pill transition-[scale]"
      >
        <UserAvatar seed={account.avatarSeed} photoUrl={account.avatarUrl} className="size-16" />
        <span className="absolute -right-0.5 -bottom-0.5 grid size-6 place-items-center rounded-pill bg-surface-elevated text-fg shadow-raised">
          <PencilIcon aria-hidden className="size-glyph-xs" />
        </span>
      </button>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="truncate type-heading-3">
          {`${account.firstName} ${account.lastName}`.trim()}
        </p>
        <button
          type="button"
          onClick={() =>
            navigator.clipboard
              .writeText(handle)
              .then(() => toast.success("Username copied", { icon: CopyIcon }))
              .catch(() => toast.error("Couldn't copy. Long-press the name instead."))
          }
          className="press flex w-fit cursor-pointer items-center gap-1.5 type-body-sm text-fg-muted transition-[color,scale] hover:text-fg"
        >
          {handle}
          <CopyIcon aria-hidden className="size-glyph-xs" />
          <span className="sr-only">Copy username</span>
        </button>
      </div>
      <Button
        variant="secondary"
        size="sm"
        iconStart={<PencilIcon aria-hidden />}
        onClick={() => setIsEditing(true)}
      >
        Edit
      </Button>
      <EditProfileSheet account={account} isOpen={isEditing} onOpenChange={setIsEditing} />
    </div>
  );
}
