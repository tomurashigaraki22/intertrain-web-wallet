"use client";

import NiceAvatar from "react-nice-avatar";
import { avatarConfig } from "@/lib/avatar-config";
import { cn } from "@/lib/utils";

type UserAvatarProps = {
  seed: string;
  photoUrl?: string | null;
  className?: string;
};

export function UserAvatar({ seed, photoUrl, className }: UserAvatarProps) {
  if (photoUrl) {
    return (
      <span className={cn("block overflow-hidden rounded-pill", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static export serves images as-is */}
        <img src={photoUrl} alt="" width={64} height={64} className="size-full object-cover" />
      </span>
    );
  }
  return (
    <span aria-hidden className={cn("block overflow-hidden rounded-pill", className)}>
      <NiceAvatar className="size-full" shape="circle" {...avatarConfig(seed)} />
    </span>
  );
}
