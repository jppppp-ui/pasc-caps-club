"use client";
import { useState, useTransition } from "react";

type N = { id: number; type: string; title: string; body: string; read_at: string | null; created_at: string };
const ICON: Record<string, string> = { points: "＋", level_up: "▲", reward_near: "◎", reward_ready: "◆", redemption: "✓", redemption_ok: "✓", redemption_cancel: "↺", welcome: "★" };

export function NotificationBell({ items, unread, markRead }: { items: N[]; unread: number; markRead: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [, start] = useTransition();
  return (
    <div className="relative">
      <button aria-label="Notificaciones" onClick={() => { setOpen(!open); if (!open && unread > 0) start(() => markRead()); }}
        className="relative grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/5 hover:border-white/30">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
        {unread > 0 && <span className="pulse-red absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-red px-1 text-[10px] font-bold">{unread}</span>}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="rise absolute right-0 z-50 mt-2 w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-white/10 bg-carbon shadow-2xl">
            <p className="border-b border-white/5 px-4 py-3 text-xs font-semibold uppercase tracking-widest text-mute">Notificaciones</p>
            <div className="max-h-[60vh] overflow-y-auto">
              {items.length === 0 ? <p className="p-6 text-center text-sm text-mute">Sin notificaciones</p> : items.map((n) => (
                <div key={n.id} className={`flex gap-3 border-b border-white/5 px-4 py-3 ${n.read_at ? "" : "bg-red/[.06]"}`}>
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/5 text-red">{ICON[n.type] ?? "•"}</span>
                  <div className="min-w-0"><p className="text-sm font-semibold">{n.title}</p><p className="text-xs text-mute">{n.body}</p>
                    <p className="mt-1 text-[10px] text-white/30">{new Date(n.created_at).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })}</p></div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
