"use client";

import { ArrowRight, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState, type KeyboardEvent } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface SearchEntry {
  label: string;
  href: string;
  group: string;
  keywords?: string;
}

/** Site-wide shortcut search: Ctrl/⌘ + K or "/" from anywhere. */
export function SiteSearch({ entries, open, onOpenChange }: { entries: SearchEntry[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && (event.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName));
      if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        onOpenChange(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onOpenChange]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = q ? entries.filter((entry) => `${entry.label} ${entry.group} ${entry.keywords ?? ""}`.toLowerCase().includes(q)) : entries.filter((entry) => entry.group === "Popular");
    return matches.slice(0, 10);
  }, [entries, query]);

  const go = (href: string) => {
    onOpenChange(false);
    setQuery("");
    router.push(href);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") { event.preventDefault(); setActive((index) => Math.min(index + 1, results.length - 1)); }
    if (event.key === "ArrowUp") { event.preventDefault(); setActive((index) => Math.max(index - 1, 0)); }
    if (event.key === "Enter" && results[active]) { event.preventDefault(); go(results[active].href); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[12vh] max-w-xl translate-y-0 p-0">
        <DialogTitle className="sr-only">Search the site</DialogTitle>
        <DialogDescription className="sr-only">Find destinations, packages, stays and pages.</DialogDescription>
        <div className="flex items-center gap-3 border-b border-line px-4 pr-14">
          <Search className="size-5 text-ink-muted" aria-hidden />
          <input
            autoFocus
            role="combobox"
            aria-expanded
            aria-controls={listId}
            aria-label="Search destinations, packages and stays"
            value={query}
            onChange={(event) => { setQuery(event.target.value); setActive(0); }}
            onKeyDown={onKeyDown}
            placeholder="Search Dubai, Kerala houseboat, villas…"
            className="h-14 w-full bg-transparent text-base outline-none placeholder:text-ink-muted"
          />
        </div>
        <ul id={listId} role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-ink-muted">Nothing matches “{query}”. Try a destination or a type of trip.</li>}
          {results.map((entry, index) => (
            <li key={entry.href + entry.label} role="option" aria-selected={index === active}>
              <button type="button" onMouseEnter={() => setActive(index)} onClick={() => go(entry.href)} className={cn("flex w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left", index === active && "bg-brand-soft")}>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink">{entry.label}</span>
                  <span className="block text-xs text-ink-muted">{entry.group}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-brand" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <p className="border-t border-line px-4 py-2.5 text-xs text-ink-muted">Tip: press <kbd className="rounded-sm border border-line px-1">/</kbd> anywhere to search.</p>
      </DialogContent>
    </Dialog>
  );
}
