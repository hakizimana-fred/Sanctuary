import { app, BrowserWindow, shell } from "electron";
import path from "node:path";
import { rendererOrigin } from "./security";

let mainWindow: BrowserWindow | null = null;
export const getMainWindow = () => mainWindow;

export function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 980,
    minHeight: 640,
    show: false,
    backgroundColor: "#0A0A0D",
    title: "The Sanctuary",
    icon: path.join(app.isPackaged ? process.resourcesPath : path.resolve(__dirname, "../.."), app.isPackaged ? "icon.png" : "build/icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
    },
  });

  win.once("ready-to-show", () => win.show());
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e, url) => {
    if (!url.startsWith(rendererOrigin())) e.preventDefault();
  });
  win.webContents.on("render-process-gone", (_e, details) => {
    // Renderer crash must not take the app down: reload the window.
    console.error("Renderer gone:", details.reason);
    if (details.reason !== "clean-exit") win.reload();
  });
  win.on("closed", () => (mainWindow = null));

  void win.loadURL(`${rendererOrigin()}/`);
  mainWindow = win;
  return win;
}
