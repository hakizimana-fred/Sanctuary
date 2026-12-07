import type { SanctuaryApi } from "@shared/ipc";

declare global {
  interface Window {
    sanctuary?: SanctuaryApi;
  }
}

/** The desktop bridge. Throws a clear error when running outside Electron (e.g. a plain browser). */
export function api(): SanctuaryApi {
  if (typeof window === "undefined" || !window.sanctuary) {
    throw new Error("Desktop bridge unavailable: open the app through Electron.");
  }
  return window.sanctuary;
}

export const hasBridge = () => typeof window !== "undefined" && !!window.sanctuary;
