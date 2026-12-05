"use client";

import type { ReactNode } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export function SettingsSheet({
  title,
  description,
  isOpen,
  onOpenChange,
  children,
}: {
  title: string;
  description: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        <SheetHeader className="p-0 text-left">
          <SheetTitle className="type-heading-3">{title}</SheetTitle>
          <SheetDescription className="type-body-sm text-fg-muted">{description}</SheetDescription>
        </SheetHeader>
        <div className="mt-6 flex flex-col gap-6">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
