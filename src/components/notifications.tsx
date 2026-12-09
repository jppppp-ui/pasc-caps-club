"use client";
import { createPortal } from "react-dom";
import { useEffect, useState, useTransition } from "react";
import { IBell } from "./icons";
import { haptic } from "./motion";

type N = { id: number; type: string; title: string; body: string; read_at: string | null; created_at: string };
const ICON: Record<string, string> = { points: "＋", level_up: "▲", reward_near: "◎", reward_ready: "◆", redemption: "✓", redemption_ok: "✓", redemption_cancel: "↺", welcome: "★" };
const TONE: Record<string, string> = { points: "text-emerald-400", level_up: "text-red", reward_ready: "text-red", reward_near: "text-amber-300" };

export function NotificationBell({ items, unread, markRead }: { items: N[]; unread: number; markRead: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [count, setCount] = useState(unread);
  const [, start] = useTransition();
  const [toast, setToast] = useState<N | null>(null);
  useEffect(() => setCount(unread), [unread]);

  // Notificación emergente para el aviso más reciente que aún no se ha mostrado en este dispositivo.
  useEffect(() => {
    const latest = items.find((n) => !n.read_at);
    if (!latest) return;
    const k = "pcc-last-toast";
    if (Number(localStorage.getItem(k) ?? 0) >= latest.id) return;
    localStorage.setItem(k, String(latest.id));
    const t1 = setTimeout(() => { setToast(latest); haptic(15); }, 900);
    const t2 = setTimeout(() => setToast(null), 7000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [items]);

  const toggle = () => {
    haptic();
    if (open) { setClosing(true); setTimeout(() => { setOpen(false); setClosing(false); }, 200); return; }
    setOpen(true);
    if (count > 0) { setCount(0); start(() => markRead()); }
  };

  return (
    <div className="relative">
      <button aria-label={`Notificaciones${count ? ` (${count} nuevas)` : ""}`} onClick={toggle}
        className="press relative grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/[.05] backdrop-blur transition hover:border-white/30">
        <span className={count > 0 ? "bell-shake" : ""}><IBell size={19} /></span>
        {count > 0 && <span className="pop pulse-red absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-red px-1 font-mono text-[10px] font-bold">{count}</span>}
      </button>
      {open && (
        <>
          {createPortal(<div className="fixed inset-0 z-[25]" onClick={toggle} />, document.body)}
          <div className={`absolute right-0 z-50 mt-3 w-[min(92vw,380px)] overflow-hidden rounded-3xl border border-white/10 bg-[#0d0d10]/95 shadow-[0_30px_60px_-20px_rgba(0,0,0,.9)] backdrop-blur-2xl ${closing ? "opacity-0 transition-opacity duration-200" : "drop-in"}`}>
            <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
              <p className="font-display text-lg uppercase tracking-wide">Notificaciones</p>
              <span className="font-mono text-[.6rem] tracking-widest text-mute">{items.length} RECIENTES</span>
            </div>
            <div className="max-h-[60vh] overflow-y-auto">
              {items.length === 0 ? <p className="p-8 text-center text-sm text-mute">Sin notificaciones</p> : items.map((n, i) => (
                <div key={n.id} className={`rise flex gap-3 border-b border-white/5 px-5 py-3.5 ${n.read_at ? "" : "bg-red/[.06]"}`} style={{ ["--d" as string]: `${Math.min(i, 8) * 40}ms` }}>
                  <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 ${TONE[n.type] ?? "text-white"}`}>{ICON[n.type] ?? "•"}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold">{n.title}</p>
                    <p className="text-xs text-white/60">{n.body}</p>
                    <p className="mt-1 font-mono text-[.6rem] text-white/30">{new Date(n.created_at).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
      {toast && (
        <div className="toast fixed inset-x-3 top-3 z-[90] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-white/10 bg-[#111114]/95 p-3 pr-4 shadow-[0_20px_50px_-12px_rgba(0,0,0,.9)] backdrop-blur-2xl" role="status" onClick={() => setToast(null)}>
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5 text-lg ${TONE[toast.type] ?? "text-red"}`}>{ICON[toast.type] ?? "•"}</span>
          <div className="min-w-0"><p className="truncate text-sm font-bold">{toast.title}</p><p className="truncate text-xs text-white/60">{toast.body}</p></div>
        </div>
      )}
    </div>
  );
}
