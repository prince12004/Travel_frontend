"use client";

import { useEffect, useState } from "react";

/** True after the first client render, for UI that depends on browser storage. */
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
  }, []);
  return hydrated;
}
