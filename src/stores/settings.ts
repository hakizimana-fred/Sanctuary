import { create } from "zustand";
import { DEFAULT_SETTINGS, type SettingKey, type SettingsShape } from "@shared/ipc";
import { api, hasBridge } from "@/lib/api";

interface SettingsState {
  settings: SettingsShape;
  loaded: boolean;
  error: string | null;
  load(): Promise<void>;
  set<K extends SettingKey>(key: K, value: SettingsShape[K]): Promise<void>;
}

export const useSettings = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  loaded: false,
  error: null,
  async load() {
    if (!hasBridge()) return set({ loaded: true, error: "Desktop bridge unavailable (not running in Electron); using defaults." });
    try {
      set({ settings: await api().settings.getAll(), loaded: true, error: null });
    } catch (e) {
      set({ loaded: true, error: e instanceof Error ? e.message : String(e) });
    }
  },
  async set(key, value) {
    const prev = get().settings;
    set({ settings: { ...prev, [key]: value } }); // optimistic
    try {
      await api().settings.set(key, value);
    } catch (e) {
      set({ settings: prev, error: e instanceof Error ? e.message : String(e) });
    }
  },
}));
