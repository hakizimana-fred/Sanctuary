import { z } from "zod";

/** Single source of truth for the IPC surface. Imported by main, preload and renderer. */
export const SETTING_KEYS = [
  "theme",
  "sidebarCollapsed",
  "reduceMotion",
  "fontScale",
  "aiEndpoint",
  "aiModel",
  "aiEmbedModel",
  "aiTemperature",
  "aiNumCtx",
  "aiNumThread",
  "aiAutoStart",
  "defaultTranslation",
  "heavenAudioOn",
  "heavenVolume",
  "heavenSoundscape",
] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

export const settingValueSchemas = {
  theme: z.enum(["dark", "light"]),
  sidebarCollapsed: z.boolean(),
  reduceMotion: z.boolean(),
  fontScale: z.number().min(0.8).max(1.6),
  aiEndpoint: z.string().url().refine((u) => /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(u), {
    message: "AI endpoint must be a loopback address",
  }),
  aiModel: z.string().max(200),
  aiEmbedModel: z.string().max(200),
  aiTemperature: z.number().min(0).max(2),
  aiNumCtx: z.number().int().min(512).max(131072),
  aiNumThread: z.number().int().min(0).max(256),
  aiAutoStart: z.boolean(),
  defaultTranslation: z.number().int().min(0),
  heavenAudioOn: z.boolean(),
  heavenVolume: z.number().min(0).max(1),
  heavenSoundscape: z.string().max(40),
} satisfies Record<SettingKey, z.ZodTypeAny>;

export type SettingsShape = { [K in SettingKey]: z.infer<(typeof settingValueSchemas)[K]> };

export const DEFAULT_SETTINGS: SettingsShape = {
  theme: "dark",
  sidebarCollapsed: false,
  reduceMotion: false,
  fontScale: 1,
  aiEndpoint: "http://127.0.0.1:11434",
  aiModel: "",
  aiEmbedModel: "",
  aiTemperature: 0.4,
  aiNumCtx: 4096,
  aiNumThread: 0,
  aiAutoStart: false,
  defaultTranslation: 0,
  heavenAudioOn: true, // ambient sound on by default on first entry; once the user mutes it the choice persists
  heavenVolume: 0.6,
  heavenSoundscape: "", // "" = the environment's own soundscape
};

export const workspaceSchema = z.object({
  id: z.number().int().optional(),
  name: z.string().trim().min(1).max(60),
  layout: z.record(z.string(), z.unknown()).default({}),
});
export type Workspace = z.infer<typeof workspaceSchema> & { id: number };

export const IPC = {
  settingsGetAll: "settings:getAll",
  settingsSet: "settings:set",
  workspacesList: "workspaces:list",
  workspacesSave: "workspaces:save",
  workspacesDelete: "workspaces:delete",
  appInfo: "app:info",
  backupExport: "backup:export",
  backupRestore: "backup:restore",
  navigate: "menu:navigate", // main -> renderer event
  rpc: "rpc:invoke",
  event: "rpc:event", // main -> renderer push events (ai streams, indexing progress)
} as const;

export interface AppInfo {
  version: string;
  platform: string;
  userDataPath: string;
  dbPath: string;
  schemaVersion: number;
  totalRamBytes: number;
  freeRamBytes: number;
  cpuCount: number;
}

export interface SanctuaryApi {
  settings: {
    getAll(): Promise<SettingsShape>;
    set<K extends SettingKey>(key: K, value: SettingsShape[K]): Promise<void>;
  };
  workspaces: {
    list(): Promise<Workspace[]>;
    save(w: z.input<typeof workspaceSchema>): Promise<Workspace>;
    delete(id: number): Promise<void>;
  };
  app: { info(): Promise<AppInfo> };
  backup: {
    export(): Promise<{ ok: boolean; path?: string }>;
    restore(): Promise<{ ok: boolean; restartRequired?: boolean }>;
  };
  onNavigate(cb: (route: string) => void): () => void;
  /** Generic validated RPC; channels are registered in main (electron/main/rpc.ts) and unknown channels are rejected. */
  invoke<T = unknown>(channel: string, payload?: unknown): Promise<T>;
  onEvent(cb: (name: string, data: unknown) => void): () => void;
}
