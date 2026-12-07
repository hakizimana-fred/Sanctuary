import { create } from "zustand";
import type { Translation } from "@shared/bible";
import { call } from "@/lib/rpc";
import { hasBridge } from "@/lib/api";
import { useSettings } from "./settings";

interface VaultStatus { enabled: boolean; locked: boolean }

interface AppState {
  translations: Translation[];
  loadTranslations(): Promise<void>;
  vault: VaultStatus;
  refreshVault(): Promise<void>;
  /** Cross-page navigation intents (set before router.push). */
  scriptureRef: string | null;
  openScripture(ref: string): void;
  libraryChunk: { docId: number; idx: number } | null;
  noteId: number | null;
  /** One-shot tab/mode request for the next page (e.g. 'silent', 'urge'). */
  intent: string | null;
  courseId: number | null;
  set(p: Partial<AppState>): void;
}

export const useApp = create<AppState>((set) => ({
  translations: [],
  async loadTranslations() { if (hasBridge()) set({ translations: await call<Translation[]>("scripture.translations") }); },
  vault: { enabled: false, locked: false },
  async refreshVault() { if (hasBridge()) set({ vault: await call<VaultStatus>("vault.status") }); },
  scriptureRef: null,
  openScripture: (ref) => set({ scriptureRef: ref }),
  libraryChunk: null, noteId: null, intent: null, courseId: null,
  set: (p) => set(p),
}));

export function useDefaultTranslation(): Translation | null {
  const t = useApp((s) => s.translations);
  const id = useSettings((s) => s.settings.defaultTranslation);
  return t.find((x) => x.id === id) ?? t[0] ?? null;
}
