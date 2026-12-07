import { app } from "electron";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const entryPath = () => path.join(process.env.XDG_CONFIG_HOME ?? path.join(os.homedir(), ".config"), "autostart", "the-sanctuary.desktop");
const markerPath = () => path.join(app.getPath("userData"), "autostart-configured");

// AppImages run from a temporary mount, so the stable path to relaunch is the image itself.
const launchTarget = () => process.env.APPIMAGE ?? process.execPath;

export const isAutostartEnabled = (): boolean => fs.existsSync(entryPath());

export function setAutostart(enabled: boolean): void {
  if (!enabled) {
    fs.rmSync(entryPath(), { force: true });
    return;
  }
  const exec = launchTarget().replace(/(["`$\\])/g, "\\$1");
  fs.mkdirSync(path.dirname(entryPath()), { recursive: true });
  fs.writeFileSync(entryPath(), [
    "[Desktop Entry]",
    "Type=Application",
    "Name=The Sanctuary",
    "Comment=Offline theology and spiritual formation",
    `Exec="${exec}"`,
    "Icon=the-sanctuary",
    "Terminal=false",
    "X-GNOME-Autostart-enabled=true",
    "X-GNOME-Autostart-Delay=3",
    "",
  ].join("\n"));
}

// Launch at login is on by default. It is set up once, so a user who turns it off from the menu (or deletes the
// entry) is not overridden on the next start.
export function ensureAutostartDefault(): void {
  if (process.platform !== "linux" || !app.isPackaged) return;
  try {
    if (fs.existsSync(markerPath())) return;
    setAutostart(true);
    fs.writeFileSync(markerPath(), "1");
  } catch (e) {
    console.error("autostart setup failed:", e);
  }
}
