"use client";
import { useEffect, useState } from "react";

type L = { rank: number; name: string; color: string; accent: string; benefits: string[] };

/** Animación especial al subir de nivel. Se muestra una sola vez por nivel alcanzado. */
export function LevelUpCelebration({ level, seenRank, markSeen, badge }: { level: L; seenRank: number; markSeen: (r: number) => Promise<void>; badge: React.ReactNode }) {
  const [open, setOpen] = useState(level.rank > seenRank);
  useEffect(() => {
    if (level.rank < seenRank) markSeen(level.rank);
  }, [level.rank, seenRank, markSeen]);
  if (!open) return null;
  const close = () => { setOpen(false); markSeen(level.rank); };
  const colors = [level.accent, "#ffffff", "#e3141d", level.accent];
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center overflow-hidden bg-black/85 p-6 backdrop-blur-md" role="dialog" aria-modal="true">
      {Array.from({ length: 60 }).map((_, i) => (
        <span key={i} className="confetti" style={{ left: `${(i * 37) % 100}%`, background: colors[i % 4], animationDuration: `${2.5 + (i % 7) * 0.4}s`, animationDelay: `${(i % 10) * 0.12}s`, borderRadius: i % 3 ? 2 : 99 }} />
      ))}
      <div className="relative text-center">
        <div className="levelup-rays pointer-events-none absolute left-1/2 top-24 -z-10 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 opacity-50"
          style={{ background: `repeating-conic-gradient(from 0deg, ${level.accent}33 0deg 8deg, transparent 8deg 24deg)`, maskImage: "radial-gradient(circle, black 20%, transparent 65%)" }} />
        <div className="levelup-burst mx-auto mb-6 w-fit drop-shadow-[0_0_40px_rgba(227,20,29,.6)]">{badge}</div>
        <p className="eyebrow rise">Nuevo nivel desbloqueado</p>
        <h2 className="rise rise-1 font-display text-7xl uppercase sm:text-8xl" style={{ color: level.accent }}>{level.name}</h2>
        <ul className="rise rise-2 mx-auto mt-5 max-w-sm space-y-1.5 text-sm text-white/80">
          {level.benefits.slice(0, 4).map((b) => <li key={b}><span className="text-red">› </span>{b}</li>)}
        </ul>
        <button onClick={close} className="btn btn-red rise rise-3 mt-8 px-8">Ver mis beneficios</button>
      </div>
    </div>
  );
}
