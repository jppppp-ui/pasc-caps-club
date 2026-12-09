import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden border-r border-white/5 lg:flex flex-col justify-between p-12">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(800px_500px_at_20%_20%,rgba(227,20,29,.22),transparent_60%)]" />
        <div className="absolute -right-24 top-1/3 -z-10 font-display text-[22rem] leading-none text-white/[.025] select-none">PC</div>
        <Link href="/"><Logo size="md" /></Link>
        <div className="rise">
          <p className="eyebrow mb-4">Programa oficial de fidelización</p>
          <h2 className="font-display text-7xl uppercase leading-[.9]">Comprar<br />tiene <span className="text-red">recompensas</span></h2>
          <p className="mt-6 max-w-md text-mute">Acumula puntos en cada compra, sube de nivel y desbloquea beneficios exclusivos de PASC CAPS.</p>
        </div>
        <p className="text-xs text-mute">© {new Date().getFullYear()} PASC CAPS</p>
      </section>
      <section className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden"><Link href="/"><Logo size="md" /></Link></div>
          {children}
        </div>
      </section>
    </main>
  );
}
