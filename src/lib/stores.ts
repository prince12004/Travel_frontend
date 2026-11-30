import type { CustomPackageDraft, FlightSearchParams } from "@travel/types";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { api } from "./api";
import { currentSession } from "./session";

const storage = createJSONStorage(() => localStorage);

/** Signed in: favourites and saved packages live on the account (guests keep them in this browser). */
const onAccount = () => !!currentSession();

export interface FavouriteItem {
  kind: "package" | "property" | "destination";
  slug: string;
  title: string;
  image: string;
  href: string;
}

interface FavouritesState {
  items: FavouriteItem[];
  toggle: (item: FavouriteItem) => Promise<void>;
  has: (kind: FavouriteItem["kind"], slug: string) => boolean;
  replace: (items: FavouriteItem[]) => void;
}

export const useFavourites = create<FavouritesState>()(
  persist(
    (set, get) => ({
      items: [],
      // Updates the list straight away; when signed in, saves to the account and rolls back if that fails.
      toggle: async (item) => {
        const before = get().items;
        const saved = before.some((entry) => entry.kind === item.kind && entry.slug === item.slug);
        set({ items: saved ? before.filter((entry) => !(entry.kind === item.kind && entry.slug === item.slug)) : [item, ...before] });
        if (!onAccount()) return;
        try {
          set({ items: saved ? await api.account.removeFavourite(item.kind, item.slug) : await api.account.saveFavourite(item) });
        } catch (error) {
          set({ items: before });
          throw error;
        }
      },
      has: (kind, slug) => get().items.some((entry) => entry.kind === kind && entry.slug === slug),
      replace: (items) => set({ items }),
    }),
    { name: "mt.favourites", storage },
  ),
);

interface SearchHistoryState {
  flights: FlightSearchParams[];
  remember: (search: FlightSearchParams) => void;
  clear: () => void;
}

export const useSearchHistory = create<SearchHistoryState>()(
  persist(
    (set) => ({
      flights: [],
      remember: (search) => set((state) => ({ flights: [search, ...state.flights.filter((item) => JSON.stringify(item) !== JSON.stringify(search))].slice(0, 5) })),
      clear: () => set({ flights: [] }),
    }),
    { name: "mt.search-history", storage },
  ),
);

export const emptyDraft = (): CustomPackageDraft => ({
  id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()),
  destinations: [],
  stays: [],
  adults: 2,
  children: 0,
  pickup: "",
  drop: "",
  services: [],
  updatedAt: new Date().toISOString(),
});

interface BuilderState {
  draft: CustomPackageDraft;
  step: number;
  saved: CustomPackageDraft[];
  update: (patch: Partial<CustomPackageDraft>) => void;
  setStep: (step: number) => void;
  save: () => Promise<void>;
  load: (id: string) => void;
  remove: (id: string) => Promise<void>;
  reset: () => void;
  replaceSaved: (saved: CustomPackageDraft[]) => void;
}

/** The custom package builder keeps its progress here so a customer can resume later. */
export const useBuilder = create<BuilderState>()(
  persist(
    (set, get) => ({
      draft: emptyDraft(),
      step: 0,
      saved: [],
      update: (patch) => set((state) => ({ draft: { ...state.draft, ...patch, updatedAt: new Date().toISOString() } })),
      setStep: (step) => set({ step }),
      save: async () => {
        const draft = get().draft;
        set((state) => ({ saved: [draft, ...state.saved.filter((item) => item.id !== draft.id)].slice(0, 10) }));
        if (onAccount()) set({ saved: await api.account.savePackage(draft) });
      },
      load: (id) => {
        const found = get().saved.find((item) => item.id === id);
        if (found) set({ draft: found, step: 0 });
      },
      remove: async (id) => {
        set((state) => ({ saved: state.saved.filter((item) => item.id !== id) }));
        if (onAccount()) set({ saved: await api.account.removePackage(id) });
      },
      reset: () => set({ draft: emptyDraft(), step: 0 }),
      replaceSaved: (saved) => set({ saved }),
    }),
    { name: "mt.custom-package", storage },
  ),
);


interface RecentBookingsState {
  references: string[];
  add: (reference: string) => void;
}

/** Lets guests get back to a booking they started without an account. */
export const useRecentBookings = create<RecentBookingsState>()(persist((set) => ({ references: [], add: (reference) => set((state) => ({ references: [reference, ...state.references.filter((item) => item !== reference)].slice(0, 10) })) }), { name: "mt.recent-bookings", storage }));
