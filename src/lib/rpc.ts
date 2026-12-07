"use client";
import { useEffect, useRef } from "react";
import { api } from "./api";

const clean = (e: unknown) => (e instanceof Error ? e.message : String(e)).replace(/^Error invoking remote method '[^']+': (Error: )?/, "");

/** Typed-by-caller wrapper over the validated main-process RPC. */
export async function call<T = unknown>(channel: string, payload?: unknown): Promise<T> {
  try { return await api().invoke<T>(channel, payload); } catch (e) { throw new Error(clean(e)); }
}

export function useEvent(name: string, cb: (data: any) => void) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    if (typeof window === "undefined" || !window.sanctuary) return;
    return window.sanctuary.onEvent((n, d) => n === name && ref.current(d));
  }, [name]);
}
