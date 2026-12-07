import { BrowserWindow, dialog } from "electron";
import fs from "node:fs";
import path from "node:path";

export const MAX_IMPORT_BYTES = 150 * 1024 * 1024;

const win = () => BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0];

/** Native file picker. Files are size-checked before they are read. */
export async function pickFiles(title: string, extensions: string[], multi = false): Promise<string[]> {
  const r = await dialog.showOpenDialog(win(), { title, properties: multi ? ["openFile", "multiSelections"] : ["openFile"], filters: [{ name: "Supported files", extensions }] });
  if (r.canceled) return [];
  for (const f of r.filePaths) {
    if (fs.statSync(f).size > MAX_IMPORT_BYTES) throw new Error(`${path.basename(f)} is larger than ${MAX_IMPORT_BYTES / 1024 / 1024} MB`);
  }
  return r.filePaths;
}

export async function saveFile(defaultName: string, ext: string, data: string | Buffer): Promise<string | null> {
  const r = await dialog.showSaveDialog(win(), { defaultPath: defaultName, filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, data);
  return r.filePath;
}
