"use client";

import type { Category, HolidayPackage } from "@travel/types";
import { AnimatePresence, motion } from "framer-motion";
import { Palmtree, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/site/empty-state";
import { PackageCard } from "@/components/site/package-card";
import { Button } from "@/components/ui/button";
import { cn, formatInr } from "@/lib/utils";

const durations = [
  { value: "", label: "Any duration" },
  { value: "short", label: "Up to 5 nights" },
  { value: "week", label: "6 to 7 nights" },
  { value: "long", label: "8 nights or more" },
];
const sorts = [
  { value: "popular", label: "Most popular" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "duration", label: "Shortest first" },
];

const fitsDuration = (nights: number, duration: string) => !duration || (duration === "short" && nights <= 5) || (duration === "week" && nights >= 6 && nights <= 7) || (duration === "long" && nights >= 8);

interface ExplorerProps {
  packages: HolidayPackage[];
  destinations: { slug: string; name: string }[];
  /** Active package categories (Admin → Categories). */
  categoryTree: Category[];
  /** Filters fixed by the page itself, e.g. a category page always filters its category (slug). */
  locked?: { category?: string; destination?: string };
}

/** Filterable package listing; every filter is mirrored in the URL so results can be shared. */
export function PackageExplorer({ packages, destinations, categoryTree, locked = {} }: ExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const priceCeiling = Math.ceil(Math.max(...packages.map((item) => item.startingPrice), 10000) / 10000) * 10000;
  const categoryParam = params.get("category") ?? "";
  const known = useMemo(() => new Set(categoryTree.flatMap((main) => [main.slug, ...main.children.map((child) => child.slug)])), [categoryTree]);
  const categories = useMemo(() => categoryParam.split(",").filter((value) => known.has(value)), [categoryParam, known]);
  const destination = locked.destination ?? params.get("destination") ?? "";
  const duration = params.get("duration") ?? "";
  const maxPrice = Number(params.get("maxPrice")) || priceCeiling;
  const sort = params.get("sort") ?? "popular";

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };

  const toggleCategory = (category: string) => {
    const next = categories.includes(category) ? categories.filter((item) => item !== category) : [...categories, category];
    update({ category: next.join(",") || null });
  };

  const results = useMemo(() => {
    const filtered = packages.filter((item) => {
      if (locked.category && !item.categorySlugs.includes(locked.category)) return false;
      if (categories.length && !categories.every((category) => item.categorySlugs.includes(category))) return false;
      if (destination && !item.destinationSlugs.includes(destination)) return false;
      if (!fitsDuration(item.nights, duration)) return false;
      return item.startingPrice <= maxPrice;
    });
    const sorted = [...filtered];
    if (sort === "price-asc") sorted.sort((a, b) => a.startingPrice - b.startingPrice);
    if (sort === "price-desc") sorted.sort((a, b) => b.startingPrice - a.startingPrice);
    if (sort === "duration") sorted.sort((a, b) => a.nights - b.nights);
    if (sort === "popular") sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    return sorted;
  }, [packages, locked.category, categories, destination, duration, maxPrice, sort]);

  const activeCount = categories.length + (destination && !locked.destination ? 1 : 0) + (duration ? 1 : 0) + (maxPrice < priceCeiling ? 1 : 0);
  // Main categories (or, on a category page, its subcategories); a picked main category reveals its subcategories.
  const lockedMain = categoryTree.find((main) => main.slug === locked.category);
  const visibleCategories = (lockedMain ? lockedMain.children : categoryTree.flatMap((main) => [main, ...(categories.includes(main.slug) ? main.children : [])]))
    .filter((category) => category.slug !== locked.category && packages.some((item) => item.categorySlugs.includes(category.slug)));

  const filters = (
    <div className="space-y-6">
      {visibleCategories.length > 0 && <fieldset>
        <legend className="text-sm font-bold text-ink">Holiday type</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {visibleCategories.map((category) => (
            <button key={category.slug} type="button" aria-pressed={categories.includes(category.slug)} onClick={() => toggleCategory(category.slug)} className={cn("h-9 rounded-md border px-3 text-sm font-semibold transition-colors", category.parentSlug && !lockedMain && "border-dashed", categories.includes(category.slug) ? "border-brand bg-brand text-on-dark" : "border-line bg-canvas text-ink hover:border-brand hover:text-brand")}>
              {category.name}
            </button>
          ))}
        </div>
      </fieldset>}
      {!locked.destination && (
        <label className="block">
          <span className="text-sm font-bold text-ink">Destination</span>
          <select value={destination} onChange={(event) => update({ destination: event.target.value || null })} className="mt-2 h-11 w-full rounded-md border border-line bg-canvas px-3 text-sm outline-none focus:border-brand">
            <option value="">All destinations</option>
            {destinations.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
          </select>
        </label>
      )}
      <fieldset>
        <legend className="text-sm font-bold text-ink">Duration</legend>
        <div className="mt-2 space-y-1">
          {durations.map((item) => (
            <label key={item.value} className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm">
              <input type="radio" name="duration" checked={duration === item.value} onChange={() => update({ duration: item.value || null })} className="size-4 accent-[var(--brand)]" />
              {item.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="flex items-center justify-between text-sm font-bold text-ink">Budget per person <span className="font-semibold text-brand">Up to {formatInr(maxPrice)}</span></span>
        <input type="range" min={10000} max={priceCeiling} step={5000} value={maxPrice} onChange={(event) => update({ maxPrice: Number(event.target.value) >= priceCeiling ? null : event.target.value })} className="mt-3 w-full accent-[var(--brand)]" aria-valuetext={formatInr(maxPrice)} />
      </label>
      {activeCount > 0 && <Button variant="ghost" size="sm" onClick={() => router.replace(pathname, { scroll: false })}><X /> Clear all filters</Button>}
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
      <aside className="hidden lg:block">
        <div className="sticky top-24 rounded-lg border border-line bg-canvas p-5">{filters}</div>
      </aside>
      <div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted"><strong className="text-ink">{results.length}</strong> {results.length === 1 ? "package" : "packages"} found</p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setFiltersOpen((value) => !value)} aria-expanded={filtersOpen}><SlidersHorizontal /> Filters{activeCount ? ` (${activeCount})` : ""}</Button>
            <label className="flex items-center gap-2 text-sm">
              <span className="hidden text-ink-muted sm:inline">Sort by</span>
              <select value={sort} onChange={(event) => update({ sort: event.target.value === "popular" ? null : event.target.value })} className="h-9 rounded-md border border-line bg-canvas px-2 text-sm font-semibold outline-none focus:border-brand" aria-label="Sort packages">
                {sorts.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
          </div>
        </div>
        <AnimatePresence initial={false}>
          {filtersOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mb-5 overflow-hidden lg:hidden">
              <div className="rounded-lg border border-line bg-canvas p-5">{filters}</div>
            </motion.div>
          )}
        </AnimatePresence>
        {results.length === 0 ? (
          <EmptyState icon={Palmtree} title="No packages match these filters" action={<Button variant="outline" onClick={() => router.replace(pathname, { scroll: false })}>Clear filters</Button>}>
            Try a wider budget or a different duration, or ask us to build one for you.
          </EmptyState>
        ) : (
          <motion.div layout className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence mode="popLayout" initial={false}>
              {results.map((item) => <PackageCard key={item.id} item={item} />)}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </div>
  );
}
