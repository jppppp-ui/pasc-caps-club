import { useId } from "react";
import type { Level } from "@/lib/loyalty";

type L = Pick<Level, "rank" | "name" | "color" | "accent">;

/** Insignia de nivel: cada rango tiene su propia forma y acabado. */
export function LevelBadge({ level, size = 40, glow = false }: { level: L; size?: number; glow?: boolean }) {
  const id = `lb${level.rank}${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const a = level.accent;
  const filter = glow ? { filter: `drop-shadow(0 0 ${size / 5}px ${a}88)` } : undefined;
  const common = { width: size, height: size, viewBox: "0 0 48 48", role: "img", "aria-label": `Nivel ${level.name}`, style: filter };
  switch (level.rank) {
    case 1: // MEMBER · anillo minimalista
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="20" fill="#0c0c0e" stroke="#f5f5f6" strokeOpacity=".9" strokeWidth="1.5" />
          <circle cx="24" cy="24" r="14" fill="none" stroke="#f5f5f6" strokeOpacity=".25" strokeDasharray="2 3" />
          <circle cx="24" cy="24" r="4" fill="#ff1f2d" />
        </svg>
      );
    case 2: // SILVER · hexágono metálico
      return (
        <svg {...common}>
          <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f4f5f7" /><stop offset=".45" stopColor="#8d939b" /><stop offset=".6" stopColor="#e9ebee" /><stop offset="1" stopColor="#6c727a" /></linearGradient></defs>
          <path d="M24 3 42 13.5v21L24 45 6 34.5v-21Z" fill={`url(#${id})`} />
          <path d="M24 9 37 16.5v15L24 39 11 31.5v-15Z" fill="#141518" />
          <path d="M18 27h12M18 22h12" stroke={`url(#${id})`} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 3: // GOLD · escudo dorado
      return (
        <svg {...common}>
          <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1c4" /><stop offset=".45" stopColor="#d6b25e" /><stop offset=".6" stopColor="#8a6a24" /><stop offset="1" stopColor="#f2d98f" /></linearGradient></defs>
          <path d="M24 2 43 9v14c0 12-9 20-19 23C14 43 5 35 5 23V9Z" fill={`url(#${id})`} />
          <path d="M24 7 38 12.5V23c0 9-6.5 15.5-14 18-7.5-2.5-14-9-14-18V12.5Z" fill="#120e05" />
          <path d="m24 14 2.6 5.5 6 .7-4.5 4.1 1.2 5.9L24 27.3l-5.3 2.9 1.2-5.9-4.5-4.1 6-.7Z" fill={`url(#${id})`} />
        </svg>
      );
    case 4: // PREMIUM · diamante facetado
      return (
        <svg {...common}>
          <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff6b74" /><stop offset=".5" stopColor="#b30f19" /><stop offset="1" stopColor="#3b060b" /></linearGradient></defs>
          <path d="M24 2 46 24 24 46 2 24Z" fill={`url(#${id})`} stroke="#ff9aa1" strokeOpacity=".6" />
          <path d="M24 2 24 46M2 24h44M13 13l22 22M35 13 13 35" stroke="#000" strokeOpacity=".28" />
          <path d="M24 12 36 24 24 36 12 24Z" fill="#14030500" stroke="#fff" strokeOpacity=".5" />
          <circle cx="24" cy="24" r="3.2" fill="#fff" />
        </svg>
      );
    default: // VIP · corona negra con luz roja
      return (
        <svg {...common} style={{ filter: `drop-shadow(0 0 ${size / 6}px rgba(255,31,45,.7))` }}>
          <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff4b56" /><stop offset="1" stopColor="#8f0a12" /></linearGradient></defs>
          <circle cx="24" cy="24" r="22" fill="#050505" stroke={`url(#${id})`} strokeWidth="2" />
          <path d="M12 31 10 17l8 6 6-10 6 10 8-6-2 14Z" fill={`url(#${id})`} />
          <rect x="12" y="33" width="24" height="3" rx="1.5" fill="#ff1f2d" />
          <circle cx="24" cy="13" r="1.6" fill="#fff" />
        </svg>
      );
  }
}

export function LevelPill({ level }: { level: Pick<Level, "name" | "accent" | "rank"> }) {
  return (
    <span className="badge" style={{ borderColor: `${level.accent}55`, color: level.accent, background: `${level.accent}12` }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: level.accent, boxShadow: `0 0 8px ${level.accent}` }} />
      {level.name}
    </span>
  );
}
