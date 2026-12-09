import Link from "next/link";
import { CountUp, Reveal } from "./motion";
export { LevelBadge, LevelPill } from "./level-badge";

/** Barra de progreso con brillo que se llena al aparecer. */
export function Progress({ value, color = "#ff1f2d", thick = false }: { value: number; color?: string; thick?: boolean }) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <div className="bar" style={thick ? { height: 12 } : undefined} role="progressbar" aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${Math.max(pct * 100, pct > 0 ? 3 : 0)}%`, background: `linear-gradient(90deg, ${color}66, ${color})`, ["--c" as string]: `${color}aa` }} />
    </div>
  );
}

/** Anillo de progreso (nivel). */
export function Ring({ value, size = 120, color = "#ff1f2d", children }: { value: number; size?: number; color?: string; children?: React.ReactNode }) {
  const pct = Math.max(0, Math.min(1, value));
  const r = 44, c = 2 * Math.PI * r;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="6" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={c}
          style={{ strokeDashoffset: c * (1 - pct), filter: `drop-shadow(0 0 6px ${color})`, transition: "stroke-dashoffset 1.8s cubic-bezier(.16,1,.3,1)", animation: "ring-in 1.8s cubic-bezier(.16,1,.3,1) both .3s", ["--from" as string]: c }} />
      </svg>
      <style>{`@keyframes ring-in{from{stroke-dashoffset:var(--from)}}`}</style>
      <div className="relative text-center">{children}</div>
    </div>
  );
}

export function PageHeader({ eyebrow, title, children, big = false }: { eyebrow?: string; title: string; children?: React.ReactNode; big?: boolean }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="rise">
        {eyebrow && <p className="eyebrow mb-2 flex items-center gap-2"><span className="h-px w-6 bg-red" />{eyebrow}</p>}
        <h1 className={`font-display uppercase leading-[.9] ${big ? "text-5xl sm:text-7xl" : "text-4xl sm:text-5xl"}`}>{title}</h1>
      </div>
      {children && <div className="rise rise-2 flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/** Indicador con contador animado. */
export function Stat({ label, value, hint, accent, money, icon, delay = 0 }: { label: string; value: number | React.ReactNode; hint?: React.ReactNode; accent?: boolean; money?: boolean; icon?: string; delay?: number }) {
  return (
    <Reveal delay={delay} className="h-full">
      <div data-spot className="panel panel-hover h-full overflow-hidden p-4 sm:p-5">
        {accent && <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-red/25 blur-2xl" />}
        <div className="relative flex items-start justify-between gap-2">
          <p className="eyebrow">{label}</p>
          {icon && <span className={`text-base ${accent ? "text-red" : "text-white/30"}`}>{icon}</span>}
        </div>
        <p className={`relative mt-3 font-display text-3xl leading-none sm:text-[2.6rem] ${accent ? "text-red text-glow-red" : ""}`}>
          {typeof value === "number" ? <CountUp value={value} format={money ? "mxn" : "int"} /> : value}
        </p>
        {hint && <p className="relative mt-2 text-xs text-mute">{hint}</p>}
      </div>
    </Reveal>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="panel relative flex flex-col items-center justify-center gap-3 overflow-hidden px-6 py-14 text-center">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-red/60 to-transparent" />
      <div className="grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-white/5">
        <span className="h-2 w-2 rounded-full bg-red pulse-red" />
      </div>
      <p className="font-display text-xl uppercase tracking-wide">{title}</p>
      {children && <div className="max-w-md text-sm text-mute">{children}</div>}
    </div>
  );
}

export function Flash({ ok, error }: { ok?: string; error?: string }) {
  if (!ok && !error) return null;
  return (
    <div className={`toast-static pop mb-5 flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm backdrop-blur ${error ? "border-red/50 bg-red/10 text-red-100" : "border-emerald-400/30 bg-emerald-400/10 text-emerald-100"}`}>
      <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${error ? "bg-red" : "bg-emerald-500"}`}>{error ? "!" : "✓"}</span>
      {error ?? ok}
    </div>
  );
}

export function Pager({ page, hasMore, base }: { page: number; hasMore: boolean; base: string }) {
  const sep = base.includes("?") ? "&" : "?";
  if (page === 1 && !hasMore) return null;
  return (
    <div className="mt-5 flex items-center justify-end gap-2">
      {page > 1 && <Link className="btn btn-ghost btn-sm" href={`${base}${sep}p=${page - 1}`}>← Anterior</Link>}
      <span className="font-mono text-xs text-mute">PÁG. {page}</span>
      {hasMore && <Link className="btn btn-ghost btn-sm" href={`${base}${sep}p=${page + 1}`}>Siguiente →</Link>}
    </div>
  );
}

export function SectionTitle({ eyebrow, title, href, linkText = "Ver todo" }: { eyebrow?: string; title: string; href?: string; linkText?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-3">
      <div>
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h2 className="font-display text-3xl uppercase leading-none sm:text-4xl">{title}</h2>
      </div>
      {href && <Link href={href} className="group flex shrink-0 items-center gap-1.5 whitespace-nowrap pb-1 font-mono text-[.7rem] uppercase tracking-[.18em] text-mute transition hover:text-white">{linkText}<span className="transition-transform group-hover:translate-x-1">→</span></Link>}
    </div>
  );
}

export const movementColor = (points: number) => (points >= 0 ? "text-emerald-400" : "text-red");
