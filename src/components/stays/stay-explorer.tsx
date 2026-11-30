"use client";

import type { Category, Property, PropertyType } from "@travel/types";
import { BedDouble, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/site/empty-state";
import { fromPrice, PropertyCard } from "@/components/site/property-card";
import { Button } from "@/components/ui/button";
import { cn, formatInr } from "@/lib/utils";


export function StayExplorer({ properties, type, categoryTree }: { properties: Property[]; type: PropertyType; categoryTree: Category[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);

  const ceiling = Math.ceil(Math.max(...properties.map(fromPrice), 5000) / 5000) * 5000;
  const maxPrice = Number(params.get("maxPrice")) || ceiling;
  const stars = Number(params.get("stars")) || 0;
  const amenityParam = params.get("amenities") ?? "";
  const amenities = useMemo(() => amenityParam.split(",").filter(Boolean), [amenityParam]);
  const pool = params.get("pool") === "1";
  const bedrooms = Number(params.get("bedrooms")) || 0;
  const category = params.get("category") ?? "";
  // Stay categories (Admin → Categories) that any of these stays has, subcategories after their parent.
  const stayCategories = categoryTree.flatMap((main) => [main, ...main.children]).filter((item) => properties.some((stay) => stay.categorySlugs.includes(item.slug)));
  const guests = (Number(params.get("adults")) || 0) + (Number(params.get("children")) || 0);
  const sort = params.get("sort") ?? "recommended";

  const allAmenities = useMemo(() => [...new Set(properties.flatMap((item) => item.amenities))].sort().slice(0, 12), [properties]);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };
  const clear = () => {
    const keep = new URLSearchParams();
    for (const key of ["destination", "checkIn", "checkOut", "rooms", "adults", "children"]) if (params.get(key)) keep.set(key, params.get(key)!);
    router.replace(`${pathname}${keep.size ? `?${keep}` : ""}`, { scroll: false });
  };

  const results = useMemo(() => {
    const list = properties.filter((item) => {
      if (fromPrice(item) > maxPrice) return false;
      if (stars && (item.starRating ?? 0) < stars) return false;
      if (amenities.some((amenity) => !item.amenities.includes(amenity))) return false;
      if (type === "villa") {
        if (pool && !item.villa?.privatePool) return false;
        if (bedrooms && (item.villa?.bedrooms ?? 0) < bedrooms) return false;
        if (guests && (item.villa?.maxGuests ?? 0) < guests) return false;
      }
      if (category && !item.categorySlugs.includes(category)) return false;
      return true;
    });
    if (sort === "price-asc") list.sort((a, b) => fromPrice(a) - fromPrice(b));
    if (sort === "price-desc") list.sort((a, b) => fromPrice(b) - fromPrice(a));
    if (sort === "rating") list.sort((a, b) => b.rating - a.rating);
    return list;
  }, [properties, maxPrice, stars, amenities, type, pool, bedrooms, guests, category, sort]);

  const chip = (active: boolean) => cn("h-9 rounded-md border px-3 text-sm font-semibold transition-colors", active ? "border-brand bg-brand text-on-dark" : "border-line bg-canvas text-ink hover:border-brand hover:text-brand");

  const filters = (
    <div className="space-y-6">
      <label className="block">
        <span className="flex items-center justify-between text-sm font-bold">Price per night <span className="font-semibold text-brand">Up to {formatInr(maxPrice)}</span></span>
        <input type="range" min={2000} max={ceiling} step={1000} value={maxPrice} onChange={(event) => update({ maxPrice: Number(event.target.value) >= ceiling ? null : event.target.value })} className="mt-3 w-full accent-[var(--brand)]" aria-valuetext={formatInr(maxPrice)} />
      </label>
      {type !== "villa" && (
        <fieldset>
          <legend className="text-sm font-bold">Star rating</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {[0, 3, 4, 5].map((value) => <button key={value} type="button" aria-pressed={stars === value} onClick={() => update({ stars: value ? String(value) : null })} className={chip(stars === value)}>{value ? `${value}★ & up` : "Any"}</button>)}
          </div>
        </fieldset>
      )}
      {type === "villa" && (
        <>
          <label className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm font-semibold"><input type="checkbox" checked={pool} onChange={(event) => update({ pool: event.target.checked ? "1" : null })} className="size-4 accent-[var(--brand)]" /> Private pool only</label>
          <fieldset>
            <legend className="text-sm font-bold">Bedrooms</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {[0, 2, 3, 4].map((value) => <button key={value} type="button" aria-pressed={bedrooms === value} onClick={() => update({ bedrooms: value ? String(value) : null })} className={chip(bedrooms === value)}>{value ? `${value}+` : "Any"}</button>)}
            </div>
          </fieldset>
        </>
      )}
      {stayCategories.length > 0 && (
        <fieldset>
          <legend className="text-sm font-bold">Type of stay</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {[{ slug: "", name: "Any" }, ...stayCategories].map((item) => <button key={item.slug || "any"} type="button" aria-pressed={category === item.slug} onClick={() => update({ category: item.slug || null })} className={chip(category === item.slug)}>{item.name}</button>)}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className="text-sm font-bold">Amenities</legend>
        <div className="mt-2 grid grid-cols-2 gap-1 lg:grid-cols-1">
          {allAmenities.map((amenity) => (
            <label key={amenity} className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm">
              <input type="checkbox" checked={amenities.includes(amenity)} onChange={() => update({ amenities: (amenities.includes(amenity) ? amenities.filter((item) => item !== amenity) : [...amenities, amenity]).join(",") || null })} className="size-4 accent-[var(--brand)]" />
              {amenity}
            </label>
          ))}
        </div>
      </fieldset>
      <Button variant="ghost" size="sm" onClick={clear}><X /> Clear filters</Button>
    </div>
  );

  const carry = new URLSearchParams();
  for (const key of ["checkIn", "checkOut", "rooms", "adults", "children"]) if (params.get(key)) carry.set(key, params.get(key)!);

  return (
    <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
      <aside className="hidden lg:block"><div className="sticky top-24 rounded-lg border border-line bg-canvas p-5">{filters}</div></aside>
      <div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted"><strong className="text-ink">{results.length}</strong> {type}{results.length === 1 ? "" : "s"} found{guests ? ` for ${guests} guests` : ""}</p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="lg:hidden" aria-expanded={open} onClick={() => setOpen((value) => !value)}><SlidersHorizontal /> Filters</Button>
            <select value={sort} onChange={(event) => update({ sort: event.target.value === "recommended" ? null : event.target.value })} aria-label="Sort stays" className="h-9 rounded-md border border-line bg-canvas px-2 text-sm font-semibold outline-none focus:border-brand">
              <option value="recommended">Recommended</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="rating">Guest rating</option>
            </select>
          </div>
        </div>
        {open && <div className="mb-5 rounded-lg border border-line bg-canvas p-5 lg:hidden">{filters}</div>}
        {results.length === 0 ? (
          <EmptyState icon={BedDouble} title={`No ${type}s match`} action={<Button variant="outline" onClick={clear}>Clear filters</Button>}>Try a higher budget or fewer filters.</EmptyState>
        ) : (
          <div className="space-y-5">
            {results.map((property) => <PropertyCard key={property.slug} property={property} query={carry.toString()} />)}
          </div>
        )}
      </div>
    </div>
  );
}
