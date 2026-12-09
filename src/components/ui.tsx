import Link from "next/link";
import type { Level } from "@/lib/loyalty";

/** Insignia exclusiva por nivel: escudo con el color del nivel y marcas según el rango. */
export function LevelBadge({ level, size = 40 }: { level: Pick<Level, "rank" | "name" | "color" | "accent">; size?: number }) {
  const id = `g${level.rank}-${size}`;
  const marks = Array.from({ length: level.rank });
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-label={`Nivel ${level.name}`} role="img">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={level.accent} />
          <stop offset="1" stopColor={level.color} />
        </linearGradient>
      </defs>
      <path d="M24 2 L43 9 V23 C43 35 34 43 24 46 C14 43 5 35 5 23 V9 Z" fill={`url(#${id})`} stroke={level.accent} strokeWidth="1.5" />
      <path d="M24 7 L38 12.5 V23 C38 32 31.5 38.5 24 41 C16.5 38.5 10 32 10 23 V12.5 Z" fill="rgba(0,0,0,.45)" />
      {level.rank === 5 ? (
        <path d="M14 30 L16 18 L21 24 L24 15 L27 24 L32 18 L34 30 Z" fill={level.accent} />
      ) : (
        marks.map((_, i) => {
          const total = level.rank;
          const x = 24 + (i - (total - 1) / 2) * 6.5;
          return <path key={i} d={`M${x} 17 l2 4.2 4.6.6-3.3 3.2.8 4.6-4.1-2.2-4.1 2.2.8-4.6-3.3-3.2 4.6-.6z`} fill={level.accent} />;
        })
      )}
      <rect x="15" y="33" width="18" height="2" rx="1" fill={level.accent} opacity=".8" />
    </svg>
  );
}

export function LevelPill({ level }: { level: Pick<Level, "name" | "accent"> }) {
  return (
    <span className="badge" style={{ borderColor: `${level.accent}66`, color: level.accent, background: `${level.accent}14` }}>
      {level.name}
    </span>
  );
}

export function Progress({ value, color = "#e3141d" }: { value: number; color?: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-white/8">
      <div className="grow h-full rounded-full" style={{ width: `${Math.round(value * 100)}%`, background: `linear-gradient(90deg, ${color}aa, ${color})` }} />
    </div>
  );
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 rise">
      <div>
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h1 className="font-display text-3xl sm:text-4xl uppercase">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, accent }: { label: string; value: React.ReactNode; hint?: React.ReactNode; accent?: boolean }) {
  return (
    <div className="panel p-4 sm:p-5">
      <p className="eyebrow">{label}</p>
      <p className={`font-display mt-2 text-3xl sm:text-4xl ${accent ? "text-red" : ""}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-mute">{hint}</p>}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="panel flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <div className="h-10 w-10 rounded-full border border-red/40 grid place-items-center text-red">◆</div>
      <p className="font-semibold">{title}</p>
      {children && <div className="max-w-md text-sm text-mute">{children}</div>}
    </div>
  );
}

export function Flash({ ok, error }: { ok?: string; error?: string }) {
  if (!ok && !error) return null;
  return (
    <div className={`mb-5 rounded-xl border px-4 py-3 text-sm rise ${error ? "border-red/50 bg-red/10 text-red-200" : "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"}`}>
      {error ?? ok}
    </div>
  );
}

export function Pager({ page, hasMore, base }: { page: number; hasMore: boolean; base: string }) {
  const sep = base.includes("?") ? "&" : "?";
  return (
    <div className="mt-4 flex items-center justify-end gap-2">
      {page > 1 && <Link className="btn btn-ghost btn-sm" href={`${base}${sep}p=${page - 1}`}>← Anterior</Link>}
      <span className="text-xs text-mute">Página {page}</span>
      {hasMore && <Link className="btn btn-ghost btn-sm" href={`${base}${sep}p=${page + 1}`}>Siguiente →</Link>}
    </div>
  );
}

export const movementColor = (points: number) => (points >= 0 ? "text-emerald-400" : "text-red");
