"use client";

import { CloseIcon } from "@worldstreet/icons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

// slides dismiss themselves and render nothing, so the row counts what is actually on screen
export function PromoRow({ label, children }: { label: string; children: ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const sync = () => {
      setCount(node.children.length);
      setActive(Math.round(node.scrollLeft / Math.max(node.clientWidth, 1)));
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(node, { childList: true });
    node.addEventListener("scroll", sync, { passive: true });
    return () => {
      observer.disconnect();
      node.removeEventListener("scroll", sync);
    };
  }, []);

  return (
    <section aria-label={label} className={cn("flex flex-col gap-3", count === 0 && "hidden")}>
      <div
        ref={scroller}
        tabIndex={count > 1 ? 0 : -1}
        className="flex snap-x snap-mandatory scroll-px-gutter gap-stack-grid overflow-x-auto overscroll-x-contain px-gutter [scrollbar-width:none] md:scroll-px-0 md:px-0 [&::-webkit-scrollbar]:hidden [&>*]:w-full [&>*]:shrink-0 [&>*]:snap-start"
      >
        {children}
      </div>
      {count > 1 && (
        <div aria-hidden className="flex justify-center gap-1.5">
          {Array.from({ length: count }, (_, index) => (
            <span
              key={index}
              className={cn(
                "h-1.5 rounded-pill transition-[width,background-color]",
                index === Math.min(active, count - 1) ? "w-4 bg-fg" : "w-1.5 bg-line"
              )}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function DismissButton({ onDismiss }: { onDismiss: () => void }) {
  return (
    <button
      type="button"
      aria-label="Dismiss"
      onClick={onDismiss}
      className="press absolute top-0 right-0 z-2 grid size-11 cursor-pointer place-items-center text-fg-muted transition-[scale,color] hover:text-fg"
    >
      <span className="grid size-8 place-items-center rounded-pill bg-surface-elevated/80 backdrop-blur-sm">
        <CloseIcon className="size-glyph-sm" />
      </span>
    </button>
  );
}
