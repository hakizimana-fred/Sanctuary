import { app, dialog, ipcMain, BrowserWindow } from "electron";
import fs from "node:fs";
import os from "node:os";
import { z } from "zod";
import { IPC, SETTING_KEYS, workspaceSchema, type AppInfo } from "../../shared/ipc";
import { backupTo, closeDatabase, dbPath, deleteWorkspace, getAllSettings, listWorkspaces, saveWorkspace, schemaVersion, setSetting } from "../database";
import { isTrustedSender } from "../security";

/** Registers a handler that rejects calls from any frame that is not the app's own origin. */
function handle(channel: string, fn: (...args: unknown[]) => unknown): void {
  ipcMain.handle(channel, async (event, ...args) => {
    if (!isTrustedSender(event)) throw new Error("Untrusted IPC sender");
    return fn(...args);
  });
}

export function registerIpc(): void {
  handle(IPC.settingsGetAll, () => getAllSettings());
  handle(IPC.settingsSet, (key, value) => {
    const k = z.enum(SETTING_KEYS).parse(key);
    setSetting(k, value);
  });

  handle(IPC.workspacesList, () => listWorkspaces());
  handle(IPC.workspacesSave, (w) => saveWorkspace(workspaceSchema.parse(w) as { id?: number; name: string; layout: Record<string, unknown> }));
  handle(IPC.workspacesDelete, (id) => deleteWorkspace(z.number().int().parse(id)));

  handle(IPC.appInfo, (): AppInfo => ({
    version: app.getVersion(),
    platform: process.platform,
    userDataPath: app.getPath("userData"),
    dbPath: dbPath(),
    schemaVersion: schemaVersion(),
    totalRamBytes: os.totalmem(),
    freeRamBytes: os.freemem(),
    cpuCount: os.cpus().length,
  }));

  handle(IPC.backupExport, async () => {
    const win = BrowserWindow.getFocusedWindow() ?? undefined;
    const stamp = new Date().toISOString().slice(0, 10);
    const res = await dialog.showSaveDialog(win!, {
      title: "Export Sanctuary backup",
      defaultPath: `sanctuary-backup-${stamp}.db`,
      filters: [{ name: "SQLite database", extensions: ["db"] }],
    });
    if (res.canceled || !res.filePath) return { ok: false };
    await backupTo(res.filePath);
    return { ok: true, path: res.filePath };
  });

  handle(IPC.backupRestore, async () => {
    const win = BrowserWindow.getFocusedWindow() ?? undefined;
    const res = await dialog.showOpenDialog(win!, {
      title: "Restore Sanctuary backup",
      properties: ["openFile"],
      filters: [{ name: "SQLite database", extensions: ["db"] }],
    });
    if (res.canceled || !res.filePaths[0]) return { ok: false };
    const src = res.filePaths[0];
    // Refuse files that are not SQLite databases (magic header check).
    const head = Buffer.alloc(16);
    const fd = fs.openSync(src, "r");
    fs.readSync(fd, head, 0, 16, 0);
    fs.closeSync(fd);
    if (head.toString("utf8", 0, 15) !== "SQLite format 3") throw new Error("Not a SQLite database file");
    closeDatabase();
    const target = dbPath();
    fs.copyFileSync(target, `${target}.pre-restore`);
    for (const ext of ["-wal", "-shm"]) fs.rmSync(`${target}${ext}`, { force: true });
    fs.copyFileSync(src, target);
    return { ok: true, restartRequired: true };
  });
}
