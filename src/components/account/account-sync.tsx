"use client";

import { useEffect, useRef } from "react";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useBuilder, useFavourites } from "@/lib/stores";

/**
 * Keeps favourites and saved custom packages on the customer's account.
 * On sign-in, anything saved in this browser while signed out is added to the
 * account and the account's list is loaded. On sign-out, the account's copy is
 * cleared from this browser so the next person doesn't see it.
 */
/** Whose account the favourites in this browser came from (survives reloads). */
const OWNER = "mt.account-owner";
const owner = () => { try { return localStorage.getItem(OWNER); } catch { return null; } };
const setOwner = (id: string | null) => { try { if (id) localStorage.setItem(OWNER, id); else localStorage.removeItem(OWNER); } catch { /* storage unavailable */ } };
const clearLocal = () => {
  useFavourites.getState().replace([]);
  useBuilder.getState().replaceSaved([]);
};

export function AccountSync() {
  const userId = useSession((state) => state.session?.user.id ?? null);
  const synced = useRef<string | null>(null);

  useEffect(() => {
    if (!userId) {
      // Signed out: remove the account's copy from this browser.
      if (owner()) { clearLocal(); setOwner(null); }
      synced.current = null;
      return;
    }
    if (synced.current === userId) return;
    synced.current = userId;
    // Someone else's account was last synced here: never merge their items into this account.
    if (owner() && owner() !== userId) clearLocal();
    // Results are dropped if the customer signs out (or switches account) while this runs.
    const current = () => useSession.getState().session?.user.id === userId;
    void (async () => {
      try {
        const merged = await api.account.mergeFavourites(useFavourites.getState().items);
        if (!current()) return;
        useFavourites.getState().replace(merged);
        setOwner(userId);
        const remote = await api.account.savedPackages();
        for (const draft of useBuilder.getState().saved.filter((item) => !remote.some((saved) => saved.id === item.id))) {
          // A package another account already saved under the same id, or the limit, just stays local.
          await api.account.savePackage(draft).catch(() => undefined);
        }
        const saved = await api.account.savedPackages();
        if (!current()) return;
        useBuilder.getState().replaceSaved(saved);
      } catch {
        // Offline or the session just ended: the browser copy stays as it is.
        if (synced.current === userId) synced.current = null;
      }
    })();
  }, [userId]);

  return null;
}
