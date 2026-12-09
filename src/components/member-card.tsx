import QRCode from "qrcode";
import type { Level } from "@/lib/loyalty";
import { num, fecha } from "@/lib/format";
import { LevelBadge } from "./ui";
import { Logo } from "./logo";

export async function qrSvg(text: string) {
  return QRCode.toString(text, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#070708", light: "#ffffff" } });
}

/** Tarjeta digital PASC CAPS CLUB. El QR contiene solo el código de cliente (no da acceso a la cuenta). */
export async function MemberCard({
  name, code, level, points, since, showQr = true,
}: { name: string; code: string; level: Level; points: number; since: string | Date; showQr?: boolean }) {
  const svg = showQr ? await qrSvg(`PASCCLUB:${code}`) : "";
  return (
    <div className="member-card w-full text-white" style={{ ["--base" as string]: level.color, ["--accent" as string]: level.accent }}>
      <div className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Logo size="sm" />
            <p className="mt-1 text-[10px] tracking-[.3em] text-white/50 uppercase">Member card</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-display text-xl tracking-widest" style={{ color: level.accent }}>{level.name}</span>
            <LevelBadge level={level} size={38} />
          </div>
        </div>
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="font-display text-4xl sm:text-5xl leading-none">{num(points)}</p>
            <p className="text-[10px] tracking-[.3em] text-white/60 uppercase mt-1">Puntos</p>
            <p className="mt-3 truncate text-base sm:text-lg font-semibold uppercase tracking-wide">{name}</p>
            <p className="font-mono text-xs sm:text-sm tracking-[.2em] text-white/70">{code} · Desde {fecha(since)}</p>
          </div>
          {showQr && (
            <div className="shrink-0 rounded-xl bg-white p-1.5 sm:p-2 shadow-lg" aria-label={`Código QR ${code}`}>
              <div className="h-16 w-16 sm:h-20 sm:w-20 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
