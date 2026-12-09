"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ISearch } from "./icons";

type R = { id: string; name: string; code: string; phone: string; points: number; active: boolean; level: { name: string; accent: string; rank: number } };

/**
 * Búsqueda dinámica: resultados mientras escribes (nombre, teléfono o código), navegación con flechas y Enter.
 * `target` decide a dónde lleva el resultado: perfil o registrar compra.
 */
export function CustomerSearch({ target = "perfil", autoFocus = false, placeholder = "Buscar cliente por nombre, teléfono o código…", compact = false }: { target?: "perfil" | "compra"; autoFocus?: boolean; placeholder?: string; compact?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<R[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [sel, setSel] = useState(0);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (q.trim().length < 2) { setRes(null); return; }
    setLoading(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/admin/clientes?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const j = await r.json();
        setRes(j.results ?? []); setSel(0); setOpen(true);
      } catch {} finally { setLoading(false); }
    }, 160);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); input.current?.focus(); } };
    document.addEventListener("mousedown", onDoc);
    if (compact) window.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); window.removeEventListener("keydown", onKey); };
  }, [compact]);

  const go = (r: R) => {
    setOpen(false); setQ("");
    router.push(target === "compra" ? `/admin/compra?cliente=${r.id}` : `/admin/clientes/${r.id}`);
  };

  return (
    <div ref={box} className="relative w-full">
      <div className={`flex items-center gap-3 rounded-2xl border border-white/10 bg-black/40 px-4 backdrop-blur transition focus-within:border-red focus-within:shadow-[0_0_0_4px_rgba(255,31,45,.14)] ${compact ? "h-11" : "h-14"}`}>
        <span className="text-white/40"><ISearch size={compact ? 17 : 20} /></span>
        <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} autoFocus={autoFocus} placeholder={placeholder} aria-label="Buscar cliente"
          onFocus={() => res && setOpen(true)}
          onKeyDown={(e) => {
            if (!res?.length) return;
            if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(res.length - 1, s + 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
            if (e.key === "Enter") { e.preventDefault(); go(res[sel]); }
            if (e.key === "Escape") setOpen(false);
          }}
          className={`w-full bg-transparent outline-none placeholder:text-white/35 ${compact ? "text-sm" : "text-base"}`} />
        {loading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-red" /> : compact && <kbd className="hidden rounded-md border border-white/15 px-1.5 py-0.5 font-mono text-[.6rem] text-white/40 xl:block">Ctrl K</kbd>}
      </div>
      {open && res && (
        <div className="drop-in absolute inset-x-0 z-50 mt-2 overflow-hidden rounded-2xl border border-white/10 bg-[#0e0e11]/95 shadow-[0_30px_60px_-20px_rgba(0,0,0,.95)] backdrop-blur-2xl" style={{ transformOrigin: "top" }}>
          {res.length === 0 ? <p className="p-5 text-center text-sm text-mute">Sin resultados para “{q}”</p> : res.map((r, i) => (
            <button key={r.id} onMouseEnter={() => setSel(i)} onClick={() => go(r)}
              className={`rise flex w-full items-center gap-3 px-4 py-3 text-left transition ${i === sel ? "bg-white/[.07]" : ""} ${r.active ? "" : "opacity-50"}`} style={{ ["--d" as string]: `${i * 30}ms` }}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border font-display text-sm" style={{ borderColor: `${r.level.accent}88`, color: r.level.rank === 1 ? "#fff" : r.level.accent }}>{r.name.split(" ").slice(0, 2).map((w) => w[0]).join("")}</span>
              <span className="min-w-0 flex-1"><span className="block truncate font-bold">{r.name}</span><span className="font-mono text-[.65rem] text-mute">{r.code} · {r.phone}</span></span>
              <span className="badge" style={{ color: r.level.rank === 1 ? "#fff" : r.level.accent, borderColor: `${r.level.accent}55` }}>{r.level.name}</span>
              <span className="w-14 text-right font-display text-xl">{new Intl.NumberFormat("es-MX").format(r.points)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
