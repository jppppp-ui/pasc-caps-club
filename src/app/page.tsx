import Link from "next/link";
import { Logo } from "@/components/logo";
import { LevelBadge } from "@/components/ui";
import { getSessionUser } from "@/lib/auth";
import { getLevels, getSettings } from "@/lib/loyalty";
import { num, mxn } from "@/lib/format";

export default async function Home() {
  const [user, levels, settings] = await Promise.all([getSessionUser(), getLevels(), getSettings()]);
  const panel = user ? (user.role === "customer" ? "/app" : "/admin") : null;
  return (
    <main className="relative overflow-hidden">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo size="md" />
        <nav className="flex items-center gap-2">
          {panel ? (
            <Link href={panel} className="btn btn-red btn-sm">Ir a mi cuenta</Link>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">Entrar</Link>
              {settings.allow_self_signup && <Link href="/registro" className="btn btn-red btn-sm">Unirme</Link>}
            </>
          )}
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-20">
        <div className="pointer-events-none absolute -right-40 top-10 -z-10 font-display text-[28rem] leading-none text-white/[.02] select-none">CLUB</div>
        <p className="eyebrow rise mb-5"><span className="text-red">●</span> Programa oficial de fidelización · PASC CAPS</p>
        <h1 className="rise rise-1 font-display text-6xl uppercase leading-[.88] sm:text-8xl lg:text-9xl">
          {settings.slogan.split(" ").slice(0, -1).join(" ")}<br />
          <span className="text-red">{settings.slogan.split(" ").slice(-1)}</span>
        </h1>
        <p className="rise rise-2 mt-8 max-w-xl text-lg text-white/70">
          Cada {mxn(settings.money_per_point)} de compra suma 1 punto. Sube de nivel, desbloquea recompensas y accede a promociones exclusivas.
        </p>
        <div className="rise rise-3 mt-10 flex flex-wrap gap-3">
          <Link href={panel ?? (settings.allow_self_signup ? "/registro" : "/login")} className="btn btn-red px-7 py-4 text-base">
            {panel ? "Ver mi tarjeta" : "Quiero mi tarjeta"}
          </Link>
          {!panel && <Link href="/login" className="btn btn-ghost px-7 py-4 text-base">Ya soy miembro</Link>}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="eyebrow mb-2">Cinco niveles</p>
            <h2 className="font-display text-4xl uppercase">Sube de nivel</h2>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {levels.map((l, i) => (
            <div key={l.rank} className={`panel panel-hover rise rise-${Math.min(i, 4)} relative overflow-hidden p-5`}>
              <div className="absolute inset-x-0 top-0 h-1" style={{ background: l.accent }} />
              <LevelBadge level={l} size={48} />
              <p className="font-display mt-4 text-2xl tracking-widest" style={{ color: l.accent }}>{l.name}</p>
              <p className="text-sm text-mute">{l.tagline}</p>
              <p className="mt-4 text-xs uppercase tracking-widest text-white/60">{l.min_points === 0 ? "Al registrarte" : `Desde ${num(l.min_points)} pts`}</p>
              <ul className="mt-3 space-y-1.5 text-sm text-white/75">
                {l.benefits.slice(0, 3).map((b) => <li key={b} className="flex gap-2"><span className="text-red">›</span>{b}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        <div className="grid gap-3 md:grid-cols-3">
          {[
            ["01", "Compra en PASC CAPS", "Muestra tu tarjeta digital o tu código QR al pagar."],
            ["02", "Suma puntos al instante", "Tus puntos aparecen en tu cuenta en cuanto se registra la compra."],
            ["03", "Canjea recompensas", "Descuentos, regalos y productos exclusivos según tu nivel."],
          ].map(([n, t, d]) => (
            <div key={n} className="panel p-6">
              <p className="font-display text-5xl text-red/80">{n}</p>
              <p className="mt-3 font-semibold uppercase tracking-wide">{t}</p>
              <p className="mt-1 text-sm text-mute">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-white/5 py-8 text-center text-xs text-mute">
        © {new Date().getFullYear()} PASC CAPS · {settings.slogan}
      </footer>
    </main>
  );
}
