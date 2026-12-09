"use client";

import * as React from "react";
import { ArrowLeftIcon, type WorldStreetIcon } from "@worldstreet/icons";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

type AppNavItem = {
  id: string;
  label: string;
  icon: WorldStreetIcon;
  badge?: number;
};

function NavButton({
  item,
  active,
  onSelect,
  className,
  labelClassName,
}: {
  item: AppNavItem;
  active: boolean;
  onSelect: (id: string) => void;
  className: string;
  labelClassName: string;
}) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={() => onSelect(item.id)}
      className={cn(
        "press flex cursor-pointer items-center transition-[color,background-color,scale] select-none",
        active ? "text-fg" : "text-fg-muted hover:text-fg",
        className
      )}
    >
      <span className="relative flex">
        {/* the selected tab fills in, so state never rests on color alone */}
        <Icon
          aria-hidden
          data-filled={active}
          className={cn("size-icon-md", active && "animate-pop")}
        />
        {!!item.badge && (
          <span className="absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-pill bg-brand-solid px-1 type-label-sm text-brand-on-solid tabular-nums">
            {item.badge}
          </span>
        )}
      </span>
      <span className={labelClassName}>{item.label}</span>
      {!!item.badge && <span className="sr-only">, {item.badge} new</span>}
    </button>
  );
}

type AppShellProps = Omit<React.ComponentProps<"div">, "title"> & {
  brand: string;
  title: React.ReactNode;
  items: AppNavItem[];
  value: string;
  onValueChange: (id: string) => void;
  onBack?: () => void;
  actions?: React.ReactNode;
  aside?: React.ReactNode;
  logo?: React.ReactNode;
  // sits at the foot of the wide rail, such as the group's logo
  railFooter?: React.ReactNode;
  dock?: React.ReactNode;
};

// an app on the web: bottom tabs on a phone, an icon rail beside one centered column on larger screens
function AppShell({
  brand,
  title,
  items,
  value,
  onValueChange,
  onBack,
  actions,
  aside,
  logo,
  railFooter,
  dock,
  children,
  className,
  ...props
}: AppShellProps) {
  return (
    <div
      data-slot="app-shell"
      data-experience="app"
      className={cn(
        "mx-auto flex min-h-[100cqh] w-full max-w-page justify-center bg-canvas text-fg md:gap-stack-lg md:px-gutter",
        className
      )}
      {...props}
    >
      <nav
        aria-label={brand}
        className="sticky top-0 hidden h-[100cqh] shrink-0 flex-col gap-stack-xs py-stack-md md:flex xl:w-sidebar"
      >
        <span className="mb-stack-sm flex h-control-lg items-center gap-stack-sm px-3">
          {logo ?? (
            <span
              aria-hidden
              className="grid size-control-sm shrink-0 place-items-center rounded-sm bg-brand-solid type-label text-brand-on-solid"
            >
              {brand.charAt(0)}
            </span>
          )}
          <span className="hidden type-heading-4 xl:inline">{brand}</span>
        </span>
        {items.map((item) => (
          <NavButton
            key={item.id}
            item={item}
            active={item.id === value}
            onSelect={onValueChange}
            className="h-control-lg gap-stack-sm rounded-pill px-3 hover:bg-surface-hover"
            labelClassName="sr-only type-body xl:not-sr-only"
          />
        ))}
        {railFooter && <div className="mt-auto hidden px-3 xl:block">{railFooter}</div>}
      </nav>

      <div className="flex min-w-0 flex-1 flex-col md:max-w-phone">
        <header className="sticky top-0 z-header box-content flex h-header shrink-0 items-center gap-stack-sm bg-canvas/90 px-gutter pt-[max(env(safe-area-inset-top),0.75rem)] backdrop-blur-md md:px-0 md:pt-0">
          {onBack && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Back"
              onClick={onBack}
              className="-ml-2 rounded-pill"
            >
              <ArrowLeftIcon />
            </Button>
          )}
          <h1 className="min-w-0 flex-1 truncate type-heading-3">{title}</h1>
          {actions}
        </header>
        <main
          id="content"
          tabIndex={-1}
          className={cn("flex-1 md:pb-stack-xl", dock ? "pb-36" : "pb-24")}
        >
          {children}
        </main>
      </div>

      {aside && (
        <aside className="sticky top-0 hidden h-[100cqh] w-rail shrink-0 flex-col lg:flex">
          <ScrollArea className="flex-1">
            <div className="py-stack-md">{aside}</div>
          </ScrollArea>
        </aside>
      )}

      {dock ?? (
        <nav
          aria-label={`${brand} tabs`}
          className="fixed inset-x-0 bottom-0 z-header flex bg-surface-default/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
        >
          {items.map((item) => (
            <NavButton
              key={item.id}
              item={item}
              active={item.id === value}
              onSelect={onValueChange}
              className="h-control-xl flex-1 flex-col justify-center gap-1"
              labelClassName="type-caption"
            />
          ))}
        </nav>
      )}
    </div>
  );
}

export { AppShell, type AppNavItem, type AppShellProps };
