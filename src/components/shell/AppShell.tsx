"use client";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { hasBridge, api } from "@/lib/api";
import { useSettings } from "@/stores/settings";
import { CommandPalette } from "./CommandPalette";
import { Sidebar } from "./Sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { settings, load } = useSettings();

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const el = document.documentElement;
    el.dataset.theme = settings.theme;
    el.dataset.reduceMotion = String(settings.reduceMotion);
    el.style.setProperty("--font-scale", String(settings.fontScale));
  }, [settings.theme, settings.reduceMotion, settings.fontScale]);

  useEffect(() => { if (!hasBridge()) return; return api().onNavigate((r) => router.push(r)); }, [router]);

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="min-w-0 flex-1 overflow-y-auto px-10 py-8">{children}</main>
      <CommandPalette />
    </div>
  );
}
