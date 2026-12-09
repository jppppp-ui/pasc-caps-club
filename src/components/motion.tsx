"use client";
import Link from "next/link";
import { Children, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const haptic = (ms = 8) => {
  try { if (!reduced()) navigator.vibrate?.(ms); } catch {}
};

/** Aparece al entrar en pantalla (una sola vez). */
export function Reveal({ children, className = "", delay = 0, as: Tag = "div" }: { children: React.ReactNode; className?: string; delay?: number; as?: "div" | "section" | "li" | "article" }) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setIn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced() || !("IntersectionObserver" in window)) return setIn(true);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setIn(true); io.disconnect(); } }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const T = Tag as "div";
  return <T ref={ref as React.RefObject<HTMLDivElement>} className={`reveal ${inView ? "in" : ""} ${className}`} style={{ ["--d" as string]: `${delay}ms` }}>{children}</T>;
}

const fmtInt = (n: number) => new Intl.NumberFormat("es-MX").format(Math.round(n));
const fmtMxn = (n: number) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);

/** Número que sube animado hasta su valor. */
export function CountUp({ value, from = 0, duration = 1400, format = "int", className }: { value: number; from?: number; duration?: number; format?: "int" | "mxn" | "pct"; className?: string }) {
  const [v, setV] = useState(from);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (reduced() || from === value) { setV(value); return; }
    let raf = 0, start = 0, started = false;
    const run = () => {
      const tick = (t: number) => {
        if (!start) start = t;
        const p = Math.min(1, (t - start) / duration);
        const e = 1 - Math.pow(1 - p, 4);
        setV(from + (value - from) * e);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !started) { started = true; run(); io.disconnect(); } });
    if (ref.current) io.observe(ref.current);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [value, from, duration]);
  const text = format === "mxn" ? fmtMxn(v) : format === "pct" ? `${Math.round(v)}%` : fmtInt(v);
  return <span ref={ref} className={className} style={{ fontVariantNumeric: "tabular-nums" }}>{text}</span>;
}

/** Contador de puntos: anima desde el último valor visto en este dispositivo y muestra lo ganado. */
export function PointsCounter({ value, storageKey, className }: { value: number; storageKey: string; className?: string }) {
  const [from, setFrom] = useState<number | null>(null);
  useEffect(() => {
    const k = `pcc-pts-${storageKey}`;
    const prev = Number(localStorage.getItem(k));
    setFrom(Number.isFinite(prev) && localStorage.getItem(k) !== null ? prev : 0);
    localStorage.setItem(k, String(value));
  }, [value, storageKey]);
  if (from === null) return <span className={className}>{fmtInt(value)}</span>;
  const delta = value - from;
  return (
    <span className="relative inline-block">
      <CountUp value={value} from={from} duration={from === 0 ? 1500 : 1800} className={className} />
      {delta > 0 && from > 0 && (
        <span className="float-up pointer-events-none absolute -right-2 -top-3 translate-x-full font-mono text-sm font-bold text-emerald-400" style={{ animationDelay: ".9s" }}>+{fmtInt(delta)}</span>
      )}
    </span>
  );
}

/** Inclinación 3D con reflejo que sigue al dedo o al cursor. En pantallas táctiles flota suavemente. */
export function Tilt({ children, className = "", max = 12 }: { children: React.ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [touch, setTouch] = useState(false);
  useEffect(() => { setTouch(window.matchMedia("(hover: none)").matches && !reduced()); }, []);
  const onMove = useCallback((e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || reduced() || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(1100px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max * 1.3}deg) scale(1.02)`;
    el.style.setProperty("--gx", `${x * 100}%`);
    el.style.setProperty("--gy", `${y * 100}%`);
  }, [max]);
  const onLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = "";
    el.style.removeProperty("--gx");
    el.style.removeProperty("--gy");
  }, []);
  return (
    <div style={{ perspective: 1100 }} className={className}>
      <div ref={ref} onPointerMove={onMove} onPointerLeave={onLeave}
        className={`transition-transform duration-500 ease-out [transform-style:preserve-3d] ${touch ? "float-card" : ""}`}>
        {children}
      </div>
    </div>
  );
}

/** Luz que sigue al cursor en los elementos con data-spot, y desplazamiento de parallax (--sy). */
export function AmbientFx() {
  useEffect(() => {
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      const t = (e.target as HTMLElement)?.closest?.("[data-spot]") as HTMLElement | null;
      if (!t) return;
      const r = t.getBoundingClientRect();
      t.style.setProperty("--mx", `${e.clientX - r.left}px`);
      t.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => document.documentElement.style.setProperty("--sy", String(Math.min(window.scrollY, 1600))));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    if (!reduced()) window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);
  return null;
}

/** Carrusel deslizable (swipe en celular, flechas y arrastre en computadora). */
export function Carousel({ children, className = "", itemClass = "w-[82%] sm:w-[46%] lg:w-[31%]", label }: { children: React.ReactNode; className?: string; itemClass?: string; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const items = Children.toArray(children);
  const [active, setActive] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: false });
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const kids = Array.from(el.children) as HTMLElement[];
    const center = el.scrollLeft + el.clientWidth / 2;
    let best = 0, bd = Infinity;
    kids.forEach((k, i) => { const d = Math.abs(k.offsetLeft + k.offsetWidth / 2 - center); if (d < bd) { bd = d; best = i; } });
    setActive(best);
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
  }, []);
  useEffect(() => { update(); }, [update, items.length]);

  const go = (dir: number) => {
    const el = ref.current;
    if (!el) return;
    haptic();
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduced() ? "auto" : "smooth" });
  };
  const to = (i: number) => {
    const el = ref.current;
    const k = el?.children[i] as HTMLElement | undefined;
    if (el && k) el.scrollTo({ left: k.offsetLeft - (el.clientWidth - k.offsetWidth) / 2, behavior: "smooth" });
  };

  return (
    <div className={`relative ${className}`} aria-roledescription="carrusel" aria-label={label}>
      <div ref={ref} onScroll={update}
        onPointerDown={(e) => { if (e.pointerType !== "mouse" || !ref.current) return; drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false }; }}
        onPointerMove={(e) => { const d = drag.current; if (!d || !ref.current) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 4) { d.moved = true; ref.current.style.scrollSnapType = "none"; ref.current.scrollLeft = d.left - dx; } }}
        onPointerUp={() => { if (ref.current) ref.current.style.scrollSnapType = ""; setTimeout(() => (drag.current = null), 0); }}
        onPointerLeave={() => { if (ref.current) ref.current.style.scrollSnapType = ""; drag.current = null; }}
        onClickCapture={(e) => { if (drag.current?.moved) { e.preventDefault(); e.stopPropagation(); } }}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 sm:-mx-0 sm:px-0 sm:scroll-px-0">
        {items.map((c, i) => <div key={i} className={`shrink-0 snap-center sm:snap-start ${itemClass}`}>{c}</div>)}
      </div>
      {items.length > 1 && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex gap-1.5">
            {items.map((_, i) => (
              <button key={i} aria-label={`Ir al elemento ${i + 1}`} onClick={() => to(i)}
                className={`h-1.5 rounded-full transition-all duration-500 ${i === active ? "w-7 bg-red" : "w-1.5 bg-white/20 hover:bg-white/40"}`} />
            ))}
          </div>
          <div className="hidden gap-2 sm:flex">
            <button onClick={() => go(-1)} disabled={edges.start} aria-label="Anterior" className="btn btn-ghost btn-icon !h-10 !w-10">←</button>
            <button onClick={() => go(1)} disabled={edges.end} aria-label="Siguiente" className="btn btn-ghost btn-icon !h-10 !w-10">→</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Pestañas con indicador que se desliza. */
export function Segmented({ items, active }: { items: { href: string; label: string }[]; active: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const el = wrap.current?.children[active + 1] as HTMLElement | undefined;
    if (el) setBox({ x: el.offsetLeft, w: el.offsetWidth });
  }, [active]);
  return (
    <div ref={wrap} className="no-scrollbar relative inline-flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-black/40 p-1 backdrop-blur">
      <span aria-hidden className="nav-indicator absolute top-1 bottom-1 rounded-xl bg-white shadow-[0_6px_20px_-8px_rgba(255,255,255,.6)]" style={{ left: 0, width: box?.w ?? 0, transform: `translateX(${box?.x ?? 0}px)`, opacity: box ? 1 : 0 }} />
      {items.map((it, i) => (
        <Link key={it.href} href={it.href} scroll={false} onClick={() => haptic()}
          className={`press relative z-10 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors duration-300 ${i === active ? "text-ink" : "text-white/60 hover:text-white"}`}>
          {it.label}
        </Link>
      ))}
    </div>
  );
}
