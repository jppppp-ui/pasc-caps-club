import Link from "next/link";
import { connection } from "next/server";
import { Logo } from "@/components/logo";
import { LevelCardPreview } from "@/components/member-card";
import { getLevels } from "@/lib/loyalty";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const levels = await getLevels();
  const vip = levels.find((l) => l.rank === 5) ?? levels[levels.length - 1];
  const gold = levels.find((l) => l.rank === 3) ?? levels[0];
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.15fr_1fr]">
      <section className="relative hidden overflow-hidden border-r border-white/[.06] p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -left-20 top-1/4 h-96 w-96 rounded-full bg-red/25 blur-[110px]" />
        <Link href="/" className="relative"><Logo size="md" /></Link>
        <div className="relative">
          <div className="relative mb-12 h-64 [perspective:1400px]">
            {gold && <div className="rise absolute left-6 top-6 w-[58%] rotate-[-10deg]" style={{ ["--d" as string]: "200ms" }}><LevelCardPreview level={gold} /></div>}
            {vip && <div className="rise absolute left-[30%] top-0 w-[62%] rotate-[6deg]" style={{ ["--d" as string]: "380ms" }}><LevelCardPreview level={vip} /></div>}
          </div>
          <p className="eyebrow mb-4">El club privado de PASC CAPS</p>
          <h2 className="font-display text-7xl uppercase leading-[.86] xl:text-8xl">No es solamente comprar.<br /><span className="text-red text-glow-red">Es pertenecer.</span></h2>
        </div>
        <p className="relative font-mono text-[.62rem] uppercase tracking-[.3em] text-mute">© {new Date().getFullYear()} PASC CAPS</p>
      </section>
      <section className="relative flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden"><Link href="/"><Logo size="md" /></Link></div>
          <div className="panel edge p-6 sm:p-8">{children}</div>
        </div>
      </section>
    </main>
  );
}
