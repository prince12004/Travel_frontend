"use client";

import { Heart } from "lucide-react";
import { useExperience } from "@/components/layout/experience-provider";
import { errorMessage } from "@/lib/api";
import { useHydrated } from "@/lib/hooks";
import { useFavourites, type FavouriteItem } from "@/lib/stores";
import { cn } from "@/lib/utils";

export function FavouriteButton({ item, className }: { item: FavouriteItem; className?: string }) {
  const hydrated = useHydrated();
  const saved = useFavourites((state) => state.items.some((entry) => entry.kind === item.kind && entry.slug === item.slug));
  const toggle = useFavourites((state) => state.toggle);
  const { notify } = useExperience();
  const active = hydrated && saved;
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={active ? `Remove ${item.title} from favourites` : `Save ${item.title} to favourites`}
      onClick={(event) => { event.preventDefault(); event.stopPropagation(); toggle(item).catch((failure) => notify(errorMessage(failure))); }}
      className={cn("grid size-9 place-items-center rounded-full bg-canvas/95 text-brand shadow-card transition-colors hover:bg-canvas", className)}
    >
      <Heart className={cn("size-4", active && "fill-danger text-danger")} />
    </button>
  );
}
