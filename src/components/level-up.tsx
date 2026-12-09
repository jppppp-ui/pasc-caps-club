"use client";
import { useEffect, useMemo, useState } from "react";
import { ownPerks } from "@/lib/format";

type L = { rank: number; name: string; color: string; accent: string; benefits: string[] };

const LINES: Record<number, string> = {
  1: "Bienvenido al club",
  2: "Ahora brillas en plata",
  3: "Acabado dorado desbloqueado",
  4: "Otro nivel de exclusividad",
  5: "Llegaste a la cima del club",
};

/** Ceremonia de ascenso de nivel. Se muestra una sola vez por nivel alcanzado. */
export function LevelUpCelebration({ level, seenRank, markSeen, card }: { level: L; seenRank: number; markSeen: (r: number) => Promise<void>; card: React.ReactNode }) {
  const [open, setOpen] = useState(level.rank > seenRank);
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    if (level.rank < seenRank) markSeen(level.rank);
    if (level.rank > seenRank) {
      try { navigator.vibrate?.([30, 60, 30, 60, 120]); } catch {}
    }
  }, [level.rank, seenRank, markSeen]);
  const particles = useMemo(() => Array.from({ length: 28 }, (_, i) => {
    const ang = (i / 28) * Math.PI * 2 + (i % 3) * 0.2;
    const dist = 160 + ((i * 53) % 180);
    return { tx: `${Math.cos(ang) * dist}px`, ty: `${Math.sin(ang) * dist}px`, d: `${0.35 + (i % 6) * 0.05}s`, s: 3 + (i % 4) * 2, c: i % 3 === 0 ? "#ffffff" : level.accent };
  }), [level.accent]);
  if (!open) return null;
  const close = () => { setClosing(true); markSeen(level.rank); setTimeout(() => setOpen(false), 380); };
  const vip = level.rank === 5;
  return (
    <div className="sheet-backdrop fixed inset-0 z-[100] grid place-items-center overflow-hidden bg-black/90 p-6 backdrop-blur-xl" data-closing={closing || undefined} role="dialog" aria-modal="true" aria-label={`Subiste a ${level.name}`}>
      <div className="lv-flash pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle at 50% 45%, ${level.accent}, transparent 60%)` }} />
      <div className="lv-rays pointer-events-none absolute left-1/2 top-[42%] h-[160vmax] w-[160vmax] opacity-40"
        style={{ background: `repeating-conic-gradient(from 0deg, ${level.accent}40 0deg 5deg, transparent 5deg 18deg)`, maskImage: "radial-gradient(circle, black 5%, transparent 45%)", transform: "translate(-50%,-50%)" }} />
      {vip && (
        <div className="pointer-events-none absolute inset-0">
          {[0, 1, 2].map((i) => (
            <span key={i} className="absolute top-0 h-[140%] w-[2px] origin-top bg-gradient-to-b from-red via-red/40 to-transparent opacity-70"
              style={{ left: `${30 + i * 20}%`, transform: `rotate(${-20 + i * 20}deg)`, animation: `fade-in 1s ease ${0.6 + i * 0.15}s both` }} />
          ))}
        </div>
      )}
      <div className="pointer-events-none absolute left-1/2 top-[38%]">
        {particles.map((p, i) => (
          <span key={i} className="particle" style={{ ["--tx" as string]: p.tx, ["--ty" as string]: p.ty, ["--pd" as string]: p.d, width: p.s, height: p.s, background: p.c, boxShadow: `0 0 10px ${p.c}` }} />
        ))}
      </div>

      <div className={`relative w-full max-w-sm text-center ${closing ? "sheet" : ""}`} data-closing={closing || undefined}>
        <div className="lv-flip mx-auto w-[86%]" style={{ filter: `drop-shadow(0 30px 60px ${level.accent}55)` }}>{card}</div>
        <p className="eyebrow rise mt-9" style={{ ["--d" as string]: "900ms" }}>Nuevo nivel desbloqueado</p>
        <h2 className="relative mt-2 overflow-hidden font-display text-[clamp(3.5rem,18vw,6.5rem)] uppercase leading-[.95]" style={{ color: level.rank === 1 ? "#f5f5f6" : level.accent, textShadow: `0 0 40px ${level.accent}66` }}>
          {level.name.split("").map((ch, i) => (
            <span key={i} className="lv-letter" style={{ animationDelay: `${1000 + i * 60}ms` }}>{ch}</span>
          ))}
        </h2>
        <p className="rise mt-1 text-sm text-white/70" style={{ ["--d" as string]: "1400ms" }}>{LINES[level.rank] ?? "Lo lograste"}</p>
        <ul className="mx-auto mt-5 max-w-xs space-y-2 text-left text-sm">
          {ownPerks(level.benefits).slice(0, 3).map((b, i) => (
            <li key={b} className="rise flex gap-2.5 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2" style={{ ["--d" as string]: `${1550 + i * 110}ms` }}>
              <span style={{ color: level.accent }}>◆</span>{b}
            </li>
          ))}
        </ul>
        <button onClick={close} className="btn btn-red rise mt-7 w-full max-w-xs" style={{ ["--d" as string]: "1950ms" }}>Entrar a mi nivel</button>
        <p className="rise mt-4 font-mono text-[.6rem] tracking-[.3em] text-white/35" style={{ ["--d" as string]: "2100ms" }}>NO ES SOLAMENTE COMPRAR · ES PERTENECER</p>
      </div>
    </div>
  );
}
