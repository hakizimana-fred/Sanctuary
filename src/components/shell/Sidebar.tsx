"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { SECTIONS } from "@/lib/sections";
import { useSettings } from "@/stores/settings";

const norm = (p: string) => (p.endsWith("/") ? p : p + "/");

export function Sidebar() {
  const pathname = norm(usePathname() ?? "/");
  const collapsed = useSettings((s) => s.settings.sidebarCollapsed);
  const set = useSettings((s) => s.set);

  return (
    <nav
      aria-label="Primary"
      className={`glass flex shrink-0 flex-col border-y-0 border-l-0 transition-[width] duration-200 ${collapsed ? "w-14" : "w-64"}`}
    >
      <div className="flex h-14 items-center justify-between px-3">
        {!collapsed && <span className="font-serif text-lg tracking-wide text-gold">The Sanctuary</span>}
        <button
          onClick={() => set("sidebarCollapsed", !collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="rounded p-1.5 text-ivory/60 hover:bg-charcoal hover:text-ivory"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>
      <ul className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
        {SECTIONS.map((s) => {
          const active = norm(s.href) === pathname;
          return (
            <li key={s.id}>
              <Link
                href={s.href}
                title={collapsed ? s.label : undefined}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-md px-2.5 py-2 text-sm transition-colors ${
                  active ? "bg-charcoal text-gold" : "text-ivory/70 hover:bg-charcoal/60 hover:text-ivory"
                }`}
              >
                <s.icon className="h-4 w-4 shrink-0" aria-hidden />
                {!collapsed && <span className="truncate">{s.label}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
