"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; icon: string; exact?: boolean };

const isActive = (path: string, item: NavItem) => (item.exact ? path === item.href : path === item.href || path.startsWith(item.href + "/"));

export function SideNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-0.5">
      {items.map((it) => {
        const a = isActive(path, it);
        return (
          <Link key={it.href} href={it.href}
            className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${a ? "bg-white/[.06] text-white" : "text-white/55 hover:bg-white/[.03] hover:text-white"}`}>
            {a && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-red" />}
            <span className={`w-5 text-center text-base ${a ? "text-red" : "text-white/40 group-hover:text-white/70"}`}>{it.icon}</span>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Barra inferior para celular. */
export function BottomNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink/90 backdrop-blur-xl lg:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="flex overflow-x-auto">
        {items.map((it) => {
          const a = isActive(path, it);
          return (
            <Link key={it.href} href={it.href} className={`flex min-w-[64px] flex-1 flex-col items-center gap-1 px-1 py-2.5 text-[10px] font-semibold uppercase tracking-wide ${a ? "text-white" : "text-white/45"}`}>
              <span className={`text-lg leading-none ${a ? "text-red" : ""}`}>{it.icon}</span>
              <span className="whitespace-nowrap">{it.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
