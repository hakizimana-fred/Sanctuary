"use client";
import { useCallback, useEffect, useState } from "react";

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [state, set] = useState<{ data: T | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(() => {
    set((s) => ({ ...s, loading: true }));
    fn().then((data) => set({ data, error: null, loading: false }), (e) => set({ data: null, error: e instanceof Error ? e.message : String(e), loading: false }));
  }, deps);
  useEffect(run, [run]);
  return { ...state, reload: run };
}
