"use client";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { haptic } from "./motion";

export type NavItem = { href: string; label: string; icon: React.ReactNode; exact?: boolean; center?: boolean };

const isActive = (path: string, it: { href: string; exact?: boolean }) =>
  it.exact ? path === it.href : path === it.href || path.startsWith(it.href + "/");

export function SideNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {items.map((it, i) => {
        const a = isActive(path, it);
        return (
          <Link key={it.href} href={it.href} onClick={() => haptic()}
            className={`group relative flex items-center gap-3 overflow-hidden rounded-xl px-3 py-2.5 text-[.86rem] font-semibold transition-all duration-300 rise ${a ? "bg-white/[.07] text-white" : "text-white/50 hover:translate-x-1 hover:bg-white/[.03] hover:text-white"}`}
            style={{ ["--d" as string]: `${i * 35}ms` }}>
            <span className={`absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-red shadow-[0_0_12px_#ff1f2d] transition-transform duration-500 ${a ? "scale-y-100" : "scale-y-0"}`} />
            <span className={`grid h-5 w-5 place-items-center transition-colors ${a ? "text-red" : "text-white/35 group-hover:text-white/80"}`}>{it.icon}</span>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Barra inferior flotante tipo app nativa, con indicador que se desliza y botón central destacado. */
export function BottomNav({ items, more }: { items: NavItem[]; more?: NavItem[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const all: NavItem[] = more ? [...items, { href: "#mas", label: "Más", icon: <Dots /> }] : items;
  const activeIdx = all.findIndex((it) => it.href !== "#mas" && isActive(path, it));
  const moreActive = more?.some((m) => isActive(path, m));
  const idx = activeIdx >= 0 ? activeIdx : moreActive ? all.length - 1 : -1;
  useEffect(() => setOpen(false), [path]);
  const w = 100 / all.length;
  return (
    <>
      <nav className="fixed inset-x-3 bottom-3 z-40 lg:hidden safe-bottom" style={{ viewTransitionName: "app-chrome" }}>
        <div className="relative flex items-stretch rounded-[1.6rem] border border-white/10 bg-[#0b0b0d]/85 px-1 py-1 shadow-[0_20px_50px_-15px_rgba(0,0,0,.9)] backdrop-blur-2xl">
          {idx >= 0 && !all[idx]?.center && (
            <span aria-hidden className="nav-indicator absolute inset-y-1 left-1 rounded-[1.3rem] bg-white/[.08]" style={{ width: `calc(${w}% - 2px)`, transform: `translateX(calc(${idx * 100}% + ${idx * 2}px))` }} />
          )}
          {all.map((it, i) => {
            const a = i === idx;
            if (it.center)
              return (
                <Link key={it.href} href={it.href} onClick={() => haptic(12)} className="press relative z-10 flex flex-1 flex-col items-center justify-end pb-1.5" aria-label={it.label}>
                  <span className={`-mt-7 grid h-14 w-14 place-items-center rounded-full border-4 border-ink bg-gradient-to-b from-[#ff3340] to-[#c20e19] text-white shadow-[0_10px_30px_-6px_rgba(255,31,45,.9)] transition-transform duration-500 ${a ? "scale-110" : ""}`}>{it.icon}</span>
                  <span className={`mt-1 text-[.6rem] font-bold uppercase tracking-wider ${a ? "text-white" : "text-white/50"}`}>{it.label}</span>
                </Link>
              );
            const inner = (
              <>
                <span className={`grid h-6 w-6 place-items-center transition-all duration-500 ${a ? "-translate-y-0.5 scale-110 text-red" : "text-white/55"}`}>{it.icon}</span>
                <span className={`text-[.6rem] font-bold uppercase tracking-wider transition-colors ${a ? "text-white" : "text-white/45"}`}>{it.label}</span>
              </>
            );
            return it.href === "#mas" ? (
              <button key="mas" onClick={() => { haptic(); setOpen(true); }} className="press relative z-10 flex flex-1 flex-col items-center gap-1 py-2">{inner}</button>
            ) : (
              <Link key={it.href} href={it.href} onClick={() => haptic()} className="press relative z-10 flex flex-1 flex-col items-center gap-1 py-2">{inner}</Link>
            );
          })}
        </div>
      </nav>
      {open && more && createPortal(<MoreSheet items={more} path={path} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function MoreSheet({ items, path, onClose }: { items: NavItem[]; path: string; onClose: () => void }) {
  const [closing, setClosing] = useState(false);
  const close = () => { setClosing(true); setTimeout(onClose, 260); };
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="sheet-backdrop absolute inset-0 bg-black/70 backdrop-blur-sm" data-closing={closing || undefined} onClick={close} />
      <div className="sheet absolute inset-x-0 bottom-0 rounded-t-[2rem] border-t border-white/10 bg-[#0d0d10] p-5 pb-8 safe-bottom" data-closing={closing || undefined}>
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-white/20" />
        <div className="grid grid-cols-3 gap-2">
          {items.map((it, i) => {
            const a = isActive(path, it);
            return (
              <Link key={it.href} href={it.href} onClick={() => haptic()} className={`press rise flex flex-col items-center gap-2 rounded-2xl border p-4 text-center text-[.7rem] font-bold uppercase tracking-wide ${a ? "border-red/50 bg-red/10 text-white" : "border-white/10 bg-white/[.03] text-white/70"}`} style={{ ["--d" as string]: `${i * 40}ms` }}>
                <span className={`grid h-7 w-7 place-items-center ${a ? "text-red" : ""}`}>{it.icon}</span>{it.label}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Dots() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>;
}
