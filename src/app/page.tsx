import Link from "next/link";
import { Logo } from "@/components/logo";
import { LevelBadge } from "@/components/level-badge";
import { LevelCardPreview } from "@/components/member-card";
import { Carousel, Reveal } from "@/components/motion";
import { getSessionUser } from "@/lib/auth";
import { getLevels, getSettings } from "@/lib/loyalty";
import { num, mxn } from "@/lib/format";

const FAN = [
  "translate(-46%, 14%) rotate(-16deg)",
  "translate(-24%, 5%) rotate(-8deg)",
  "translate(0, 0) rotate(0deg)",
  "translate(24%, 5%) rotate(8deg)",
  "translate(46%, 14%) rotate(16deg)",
];

export default async function Home() {
  const [user, levels, settings] = await Promise.all([getSessionUser(), getLevels(), getSettings()]);
  const panel = user ? (user.role === "customer" ? "/app" : "/admin") : null;
  const join = panel ?? (settings.allow_self_signup ? "/registro" : "/login");
  return (
    <main className="relative overflow-hidden">
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo size="md" />
        <nav className="flex items-center gap-2">
          {panel ? <Link href={panel} className="btn btn-red btn-sm">Mi cuenta</Link> : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">Entrar</Link>
              {settings.allow_self_signup && <Link href="/registro" className="btn btn-red btn-sm hidden sm:inline-flex">Unirme</Link>}
            </>
          )}
        </nav>
      </header>

      {/* ═══ HERO ═══ */}
      <section className="relative mx-auto max-w-7xl px-5 pb-10 pt-6 sm:px-8 sm:pt-12">
        <p className="eyebrow rise flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-red pulse-red" />El club privado de PASC CAPS</p>
        <h1 className="display-xl rise rise-1 mt-5">
          No es<br />solamente<br />comprar.
        </h1>
        <h2 className="display-xl rise rise-2 text-red text-glow-red">Es pertenecer.</h2>
        <div className="mt-8 grid items-end gap-8 lg:grid-cols-[1fr_auto]">
          <p className="rise rise-3 max-w-lg text-lg text-white/70">
            {settings.slogan}. Cada {mxn(settings.money_per_point)} suma <b className="text-white">{settings.points_per_block} puntos</b>. Sube de nivel, desbloquea recompensas y accede a drops exclusivos.
          </p>
          <div className="rise rise-4 flex flex-wrap gap-3">
            <Link href={join} className="btn btn-red px-8 py-4 text-base">{panel ? "Ver mi tarjeta" : "Quiero mi tarjeta"}</Link>
            {!panel && <Link href="/login" className="btn btn-ghost px-8 py-4 text-base">Ya soy miembro</Link>}
          </div>
        </div>
      </section>

      {/* ═══ Abanico de tarjetas ═══ */}
      <section className="relative mx-auto max-w-5xl px-5 pb-20 pt-6 sm:px-8">
        <div className="pointer-events-none absolute inset-x-0 top-1/3 mx-auto h-72 max-w-xl rounded-full bg-red/25 blur-[100px]" />
        <div className="card-stack group relative mx-auto aspect-[2.3/1] w-full max-w-3xl" style={{ transform: "translateY(calc(var(--sy, 0) * -.08px))" }}>
          {levels.map((l, i) => (
            <div key={l.rank} className="absolute left-1/2 top-0 w-[52%] -translate-x-1/2 transition-transform duration-700 ease-out [transform:var(--fan)] group-hover:[transform:var(--spread)] sm:w-[46%]" style={{ zIndex: i + 1, ["--fan" as string]: FAN[i], ["--spread" as string]: FAN[i].replace(/translate\(([-\d.]+)%/, (_, x) => `translate(${Number(x) * 1.35}%`) }}>
              <div className="rise" style={{ ["--d" as string]: `${300 + i * 110}ms` }}>
                <LevelCardPreview level={l} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ═══ Marquesina ═══ */}
      <div className="marquee border-y border-white/[.07] bg-red py-3 text-white">
        {[0, 1].map((k) => (
          <div key={k} aria-hidden={k === 1}>
            {["PASC CAPS CLUB", "Es pertenecer", "Member", "Silver", "Gold", "Premium", "VIP", "Comprar tiene recompensas"].map((t, i) => (
              <span key={i} className="flex items-center gap-10 whitespace-nowrap font-display text-xl uppercase tracking-[.14em]">{t}<span>✦</span></span>
            ))}
          </div>
        ))}
      </div>

      {/* ═══ Niveles ═══ */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div><p className="eyebrow mb-2">Cinco niveles</p><h2 className="font-display text-5xl uppercase leading-[.9] sm:text-7xl">Sube.<br /><span className="text-outline">Desbloquea.</span></h2></div>
          <p className="max-w-sm text-white/60">Cada nivel tiene su propia tarjeta, beneficios y promociones. Tu nivel depende de los puntos que acumulas comprando.</p>
        </Reveal>
        <Carousel label="Niveles" itemClass="w-[80%] sm:w-[45%] lg:w-[31%]">
          {levels.map((l) => (
            <div key={l.rank} data-spot className="panel panel-hover h-full overflow-hidden p-4">
              <LevelCardPreview level={l} />
              <div className="mt-4 flex items-center gap-2"><LevelBadge level={l} size={26} /><p className="font-display text-2xl tracking-[.12em]" style={{ color: l.rank === 1 ? "#f5f5f6" : l.accent }}>{l.name}</p></div>
              <p className="text-sm text-mute">{l.tagline} · {l.min_points === 0 ? "al registrarte" : `desde ${num(l.min_points)} pts`}</p>
              <ul className="mt-3 space-y-1.5 text-sm text-white/75">{l.benefits.slice(0, 3).map((b) => <li key={b} className="flex gap-2"><span className="text-red">›</span>{b}</li>)}</ul>
            </div>
          ))}
        </Carousel>
      </section>

      {/* ═══ Cómo funciona ═══ */}
      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <div className="grid gap-px overflow-hidden rounded-[1.6rem] border border-white/10 bg-white/10 md:grid-cols-3">
          {[
            ["01", "Muestra tu QR", "En caja, muestra tu tarjeta digital. Te encontramos en segundos."],
            ["02", "Suma al instante", `${settings.points_per_block} puntos por cada ${mxn(settings.money_per_point)}. Aparecen en tu cuenta en cuanto pagas.`],
            ["03", "Canjea y sube", "Descuentos, regalos y drops exclusivos según tu nivel."],
          ].map(([n, t, d], i) => (
            <Reveal key={n} delay={i * 120} className="bg-ink p-7 sm:p-9">
              <p className="text-outline-red font-display text-7xl">{n}</p>
              <p className="mt-4 font-display text-2xl uppercase">{t}</p>
              <p className="mt-2 text-sm text-white/60">{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ═══ CTA ═══ */}
      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] border border-red/40 bg-gradient-to-br from-[#3b060b] via-[#120204] to-black p-8 sm:p-14">
            <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-red/40 blur-[90px]" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-256.png" alt="" className="pointer-events-none absolute -bottom-10 -right-10 w-64 rotate-[-12deg] opacity-20 sm:w-80" />
            <p className="eyebrow relative !text-white/60">Membresía gratuita</p>
            <h2 className="relative mt-2 font-display text-5xl uppercase leading-[.9] sm:text-7xl">Entra al club.</h2>
            <p className="relative mt-4 max-w-md text-white/70">Tu tarjeta digital, tus puntos y tus recompensas en el celular.</p>
            <Link href={join} className="btn btn-white relative mt-8 px-8 py-4 text-base">{panel ? "Ir a mi cuenta" : "Crear mi cuenta"}</Link>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-white/5 py-8 text-center font-mono text-[.62rem] uppercase tracking-[.3em] text-mute">
        © {new Date().getFullYear()} PASC CAPS · No es solamente comprar · Es pertenecer
      </footer>
    </main>
  );
}
