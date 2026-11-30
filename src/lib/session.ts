import type { AuthSession } from "@travel/types";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface SessionState {
  session: AuthSession | null;
  setSession: (session: AuthSession | null) => void;
  updateUser: (user: AuthSession["user"]) => void;
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      session: null,
      setSession: (session) => set({ session }),
      updateUser: (user) => set((state) => (state.session ? { session: { ...state.session, user } } : state)),
    }),
    { name: "mt.session", storage: createJSONStorage(() => localStorage) },
  ),
);

export function currentSession() {
  if (typeof window === "undefined") return null;
  const session = useSession.getState().session;
  return session && Date.parse(session.expiresAt) > Date.now() ? session : null;
}
