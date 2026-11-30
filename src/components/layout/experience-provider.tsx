"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { PackageFilter, SearchTab } from "@travel/types";

export type SiteDialog = { kind: "callback"; topic: string } | null;

interface ExperienceValue {
  tab: SearchTab;
  setTab: (tab: SearchTab) => void;
  packageFilter: PackageFilter;
  setPackageFilter: (filter: PackageFilter) => void;
  dialog: SiteDialog;
  setDialog: (dialog: SiteDialog) => void;
  notify: (message: string) => void;
}

const ExperienceContext = createContext<ExperienceValue | null>(null);

export function useExperience() {
  const value = useContext(ExperienceContext);
  if (!value) throw new Error("useExperience must be used inside ExperienceProvider");
  return value;
}

export function ExperienceProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false } } }));
  const [tab, setTab] = useState<SearchTab>("flights");
  const [packageFilter, setPackageFilter] = useState<PackageFilter>("All Packages");
  const [dialog, setDialog] = useState<SiteDialog>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const notify = useCallback((message: string) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3600);
  }, []);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const value = useMemo(
    () => ({ tab, setTab, packageFilter, setPackageFilter, dialog, setDialog, notify }),
    [tab, packageFilter, dialog, notify],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <ExperienceContext.Provider value={value}>
          {children}
          <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-5 z-[70] flex justify-center">
            <AnimatePresence>
              {toast && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="max-w-md rounded-md bg-brand-deep px-4 py-3 text-sm text-on-dark shadow-panel">
                  {toast}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </ExperienceContext.Provider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
