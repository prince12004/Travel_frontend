"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ComponentProps } from "react";
import { DayPicker } from "react-day-picker";
import { cn } from "@/lib/utils";

export function Calendar({ className, classNames, ...props }: ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      className={cn("p-3", className)}
      classNames={{
        months: "relative flex flex-col gap-6 sm:flex-row",
        month: "space-y-3",
        month_caption: "flex h-9 items-center justify-center",
        caption_label: "text-sm font-semibold text-ink",
        nav: "absolute inset-x-0 top-0 z-10 flex h-9 items-center justify-between",
        button_previous: "grid size-9 place-items-center rounded-md text-brand hover:bg-brand-soft disabled:opacity-30",
        button_next: "grid size-9 place-items-center rounded-md text-brand hover:bg-brand-soft disabled:opacity-30",
        month_grid: "border-collapse",
        weekdays: "flex",
        weekday: "w-10 text-center text-xs font-medium text-ink-muted",
        week: "mt-1 flex",
        day: "size-10 p-0 text-center text-sm",
        day_button: "size-10 rounded-md font-medium text-ink transition-colors hover:bg-brand-soft",
        selected: "[&>button]:bg-brand [&>button]:text-on-dark [&>button]:hover:bg-brand-hover",
        today: "[&>button]:underline [&>button]:decoration-accent [&>button]:decoration-2 [&>button]:underline-offset-4",
        outside: "opacity-40",
        disabled: "[&>button]:cursor-not-allowed [&>button]:text-ink-muted/40 [&>button]:hover:bg-transparent",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) => (orientation === "left" ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />),
      }}
      {...props}
    />
  );
}
