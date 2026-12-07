import { contextBridge, ipcRenderer } from "electron";
import { IPC, type SanctuaryApi } from "../shared/ipc";

const api: SanctuaryApi = {
  settings: {
    getAll: () => ipcRenderer.invoke(IPC.settingsGetAll),
    set: (key, value) => ipcRenderer.invoke(IPC.settingsSet, key, value),
  },
  workspaces: {
    list: () => ipcRenderer.invoke(IPC.workspacesList),
    save: (w) => ipcRenderer.invoke(IPC.workspacesSave, w),
    delete: (id) => ipcRenderer.invoke(IPC.workspacesDelete, id),
  },
  app: { info: () => ipcRenderer.invoke(IPC.appInfo) },
  backup: {
    export: () => ipcRenderer.invoke(IPC.backupExport),
    restore: () => ipcRenderer.invoke(IPC.backupRestore),
  },
  invoke: (channel, payload) => ipcRenderer.invoke(IPC.rpc, channel, payload),
  onEvent(cb) {
    const handler = (_: unknown, p: { name: string; data: unknown }) => cb(p.name, p.data);
    ipcRenderer.on(IPC.event, handler);
    return () => ipcRenderer.removeListener(IPC.event, handler);
  },
  onNavigate(cb) {
    const handler = (_: unknown, route: string) => cb(route);
    ipcRenderer.on(IPC.navigate, handler);
    return () => ipcRenderer.removeListener(IPC.navigate, handler);
  },
};

contextBridge.exposeInMainWorld("sanctuary", api);
