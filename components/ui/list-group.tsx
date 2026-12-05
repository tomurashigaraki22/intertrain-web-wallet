import { ChevronRightIcon } from "@worldstreet/icons";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ListGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      {title && <h2 className="px-1 type-label text-fg-muted">{title}</h2>}
      <ul className="flex flex-col rounded-dialog bg-surface-default p-1.5">{children}</ul>
    </section>
  );
}

type ListRowProps = {
  leading?: ReactNode;
  title: string;
  detail?: string;
  badge?: ReactNode;
  trailing?: ReactNode;
  href?: string;
  onSelect?: () => void;
};

const row =
  "press flex w-full cursor-pointer items-center gap-3 rounded-card px-2.5 py-3 text-left transition-[scale,background-color] hover:bg-surface-hover";

export function ListRow({ leading, title, detail, badge, trailing, href, onSelect }: ListRowProps) {
  const body = (
    <>
      {leading}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate type-body font-medium">{title}</span>
        {detail && <span className="truncate type-caption text-fg-muted">{detail}</span>}
        {badge && <span className="pt-1">{badge}</span>}
      </span>
      {trailing ?? (
        <ChevronRightIcon aria-hidden className="size-glyph-sm shrink-0 text-fg-muted" />
      )}
    </>
  );
  return (
    <li>
      {href ? (
        <Link href={href} className={row}>
          {body}
        </Link>
      ) : (
        <button type="button" onClick={onSelect} className={cn(row)}>
          {body}
        </button>
      )}
    </li>
  );
}

export function RowIcon({ children }: { children: ReactNode }) {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-control bg-surface-elevated text-fg">
      {children}
    </span>
  );
}
