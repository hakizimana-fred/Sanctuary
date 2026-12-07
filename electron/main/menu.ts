import { app, Menu, type MenuItemConstructorOptions } from "electron";
import { IPC } from "../shared/ipc";
import { isDev } from "./env";
import { getMainWindow } from "./window-manager";
import { isAutostartEnabled, setAutostart } from "./autostart";

const go = (route: string) => () => getMainWindow()?.webContents.send(IPC.navigate, route);

export function installMenu(): void {
  const template: MenuItemConstructorOptions[] = [
    {
      label: "Sanctuary",
      submenu: [
        { label: "Home", accelerator: "CmdOrCtrl+1", click: go("/") },
        { label: "Settings", accelerator: "CmdOrCtrl+,", click: go("/settings") },
        { type: "separator" },
        ...(process.platform === "linux" && app.isPackaged
          ? ([{ label: "Launch at login", type: "checkbox", checked: isAutostartEnabled(), click: (item) => setAutostart(item.checked) }, { type: "separator" }] as MenuItemConstructorOptions[])
          : []),
        { role: "quit" },
      ],
    },
    { role: "editMenu" },
    {
      label: "View",
      submenu: [
        { role: "togglefullscreen" },
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        ...(isDev ?  ([{ type: "separator" }, { role: "toggleDevTools" }, { role: "reload" }] as MenuItemConstructorOptions[]) : []),
      ],
    },
    { role: "windowMenu" },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
