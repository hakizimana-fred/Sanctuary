import { ipcMain, BrowserWindow, type IpcMainInvokeEvent } from "electron";
import type { z } from "zod";
import { IPC } from "../shared/ipc";
import { isTrustedSender } from "./security";

type Handler = (input: unknown, event: IpcMainInvokeEvent) => unknown | Promise<unknown>;
const registry = new Map<string, Handler>();

/** Register a validated RPC channel. Input is parsed by `schema` before the handler runs. */
export function rpc<S extends z.ZodType>(channel: string, schema: S, fn: (input: z.infer<S>, event: IpcMainInvokeEvent) => unknown | Promise<unknown>): void {
  if (registry.has(channel)) throw new Error(`Duplicate RPC channel ${channel}`);
  registry.set(channel, (raw, ev) => fn(schema.parse(raw), ev));
}

export function installRpc(): void {
  ipcMain.handle(IPC.rpc, async (event, channel: unknown, payload: unknown) => {
    if (!isTrustedSender(event)) throw new Error("Untrusted IPC sender");
    const h = typeof channel === "string" ? registry.get(channel) : undefined;
    if (!h) throw new Error(`Unknown channel: ${String(channel)}`);
    return h(payload, event);
  });
}

/** Push an event to every window (renderer filters by name/request id). */
export function emit(name: string, data: unknown): void {
  for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send(IPC.event, { name, data });
}
