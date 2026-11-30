"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Native scroll-snap carousel: touch and trackpad work with no carousel library. */
export function ScrollRail({ heading, children, label, className }: { heading: (controls: ReactNode) => ReactNode; children: ReactNode; label: string; className?: string }) {
  const railRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const sync = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    setEdges({ start: rail.scrollLeft <= 4, end: rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [sync]);

  const move = (direction: 1 | -1) => {
    const rail = railRef.current;
    const card = rail?.firstElementChild as HTMLElement | null;
    if (!rail || !card) return;
    rail.scrollBy({ left: direction * (card.offsetWidth + 20), behavior: "smooth" });
  };

  const controls = (
    <div className="flex gap-2">
      {([-1, 1] as const).map((direction) => {
        const disabled = direction === -1 ? edges.start : edges.end;
        const Icon = direction === -1 ? ChevronLeft : ChevronRight;
        return (
          <button
            key={direction}
            type="button"
            onClick={() => move(direction)}
            disabled={disabled}
            aria-label={`${direction === -1 ? "Previous" : "Next"} ${label}`}
            className="grid size-11 place-items-center rounded-md border border-line bg-canvas text-brand transition-colors hover:border-brand hover:bg-brand hover:text-on-dark disabled:pointer-events-none disabled:opacity-40"
          >
            <Icon className="size-5" />
          </button>
        );
      })}
    </div>
  );

  return (
    <div>
      {heading(controls)}
      <div
        ref={railRef}
        onScroll={sync}
        role="group"
        aria-label={label}
        className={cn(
          "no-scrollbar rail-bleed flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}
