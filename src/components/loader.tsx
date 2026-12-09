/** Pantalla de carga propia: emblema con anillo rojo y barra de luz. */
export function Loader({ label = "Cargando" }: { label?: string }) {
  return (
    <div className="grid min-h-[60dvh] place-items-center" role="status" aria-label={label}>
      <div className="flex flex-col items-center gap-5">
        <div className="relative h-20 w-20">
          <svg viewBox="0 0 100 100" className="loader-ring absolute inset-0">
            <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="3" />
            <circle cx="50" cy="50" r="46" fill="none" stroke="#ff1f2d" strokeWidth="3" strokeLinecap="round" strokeDasharray="70 220" style={{ filter: "drop-shadow(0 0 6px #ff1f2d)" }} />
          </svg>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-256.png" alt="" className="absolute inset-3 h-14 w-14 rounded-full opacity-90" />
        </div>
        <div className="relative h-[2px] w-32 overflow-hidden rounded-full bg-white/10">
          <span className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-red to-transparent" style={{ animation: "loader-bar 1.1s ease-in-out infinite" }} />
        </div>
        <p className="font-mono text-[.62rem] tracking-[.4em] text-white/40">PASC CAPS CLUB</p>
      </div>
    </div>
  );
}
