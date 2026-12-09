import { ViewTransition } from "react";
import QRCode from "qrcode";
import type { Level } from "@/lib/loyalty";
import { num, fecha } from "@/lib/format";
import { getLogoId } from "@/lib/brand";
import { LevelBadge } from "./level-badge";
import { PointsCounter, Tilt } from "./motion";

export async function qrSvg(text: string) {
  return QRCode.toString(text, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#050506", light: "#ffffff" } });
}

/**
 * Tarjeta digital PASC CAPS CLUB con un acabado distinto por nivel.
 * El QR contiene solo el código de cliente: sirve para identificarlo en tienda, no da acceso a la cuenta.
 */
export async function MemberCard({
  name, code, level, points, since, showQr = true, animate = false, tilt = true, morph = false,
}: { name: string; code: string; level: Level; points: number; since: string | Date; showQr?: boolean; animate?: boolean; tilt?: boolean; morph?: boolean }) {
  const [svg, logoId] = await Promise.all([showQr ? qrSvg(`PASCCLUB:${code}`) : Promise.resolve(""), getLogoId()]);
  const rank = Math.min(5, Math.max(1, level.rank));
  const dark = rank === 2; // SILVER usa texto oscuro sobre metal
  const card = (
    <div className={`mcard mcard-${rank} w-full select-none`} style={{ ["--accent" as string]: level.accent }}>
      <span className="watermark">{level.name}</span>
      <div className="sheen" />
      <div className="glare" />
      <div className="relative z-[5] flex h-full flex-col justify-between p-[5.5%]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoId ? `/api/images/${logoId}` : "/brand/logo-256.png"} alt="PASC CAPS" className="h-[clamp(2rem,9vw,2.75rem)] w-[clamp(2rem,9vw,2.75rem)] rounded-full object-contain" />
            <div className="leading-none">
              <p className={`font-display text-[clamp(.8rem,3.4vw,1rem)] tracking-[.14em] ${dark ? "text-[#111216]" : ""}`}>PASC CAPS <span className={dark ? "" : "text-red"}>CLUB</span></p>
              <p className={`muted mt-1 font-mono text-[clamp(.5rem,2vw,.6rem)] tracking-[.3em] ${dark ? "" : "text-white/50"}`}>MEMBER CARD</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`font-display text-[clamp(1rem,4.6vw,1.45rem)] tracking-[.12em] ${rank === 3 ? "text-gold" : ""}`} style={rank === 3 || dark ? undefined : { color: rank === 1 ? "#f5f5f6" : level.accent }}>{level.name}</span>
            <LevelBadge level={level} size={34} />
          </div>
        </div>

        <div className="chip" aria-hidden />

        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display text-[clamp(2rem,10vw,3.4rem)] leading-none">
              {animate ? <PointsCounter value={points} storageKey={code} /> : num(points)}
              <span className={`muted ml-1.5 font-mono text-[clamp(.55rem,2.2vw,.7rem)] tracking-[.25em] ${dark ? "" : "text-white/55"}`}>PTS</span>
            </p>
            <p className="mt-[3%] truncate text-[clamp(.8rem,3.6vw,1.05rem)] font-bold uppercase tracking-[.08em]">{name}</p>
            <p className={`muted font-mono text-[clamp(.55rem,2.4vw,.72rem)] tracking-[.18em] ${dark ? "" : "text-white/60"}`}>{code} · DESDE {fecha(since).toUpperCase()}</p>
          </div>
          {showQr && (
            <div className="shrink-0 rounded-xl bg-white p-[.35rem] shadow-[0_8px_20px_-6px_rgba(0,0,0,.6)]" aria-label={`Código QR ${code}`}>
              <div className="h-[clamp(3.6rem,16vw,5rem)] w-[clamp(3.6rem,16vw,5rem)] [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
  const body = tilt ? <Tilt>{card}</Tilt> : card;
  return morph ? <ViewTransition name="member-card" share="card-morph" default="none">{body}</ViewTransition> : body;
}

/** Tarjeta pequeña sin datos personales (portada, niveles). */
export function LevelCardPreview({ level, className = "" }: { level: Level; className?: string }) {
  const rank = Math.min(5, Math.max(1, level.rank));
  const dark = rank === 2;
  return (
    <div className={`mcard mcard-${rank} w-full ${className}`} style={{ ["--accent" as string]: level.accent }}>
      <span className="watermark">{level.name}</span>
      <div className="sheen" />
      <div className="relative z-[5] flex h-full flex-col justify-between p-[6%]">
        <div className="flex items-center justify-between">
          <span className={`font-mono text-[.55rem] tracking-[.3em] ${dark ? "text-black/60" : "text-white/55"}`}>PASC CAPS CLUB</span>
          <LevelBadge level={level} size={28} />
        </div>
        <div>
          <p className={`font-display text-2xl tracking-[.14em] ${rank === 3 ? "text-gold" : ""}`} style={rank === 3 || dark ? undefined : { color: rank === 1 ? "#f5f5f6" : level.accent }}>{level.name}</p>
          <p className={`font-mono text-[.55rem] tracking-[.2em] ${dark ? "text-black/60" : "text-white/55"}`}>{level.min_points === 0 ? "AL UNIRTE" : `DESDE ${num(level.min_points)} PTS`}</p>
        </div>
      </div>
    </div>
  );
}
