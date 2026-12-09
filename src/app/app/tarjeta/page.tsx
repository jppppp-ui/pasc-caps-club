import { requireCustomer } from "@/lib/auth";
import { getMe } from "@/lib/customer-view";
import { MemberCard, qrSvg } from "@/components/member-card";
import { LevelBadge } from "@/components/level-badge";

export const metadata = { title: "Mi tarjeta" };

export default async function Tarjeta() {
  const me = await requireCustomer();
  const { c, info } = await getMe(me.customer_id);
  const svg = await qrSvg(`PASCCLUB:${c.code}`);
  return (
    <div className="mx-auto max-w-md">
      <div className="mb-6 text-center rise"><p className="eyebrow">PASC CAPS CLUB</p><h1 className="font-display text-5xl uppercase">Mi tarjeta</h1></div>
      <MemberCard name={c.full_name} code={c.code} level={info.current} points={c.points_balance} since={c.created_at} showQr={false} morph animate />
      <div className="panel edge rise rise-2 mt-6 overflow-hidden p-6 text-center">
        <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-48 w-48 rounded-full bg-red/25 blur-3xl" />
        <p className="relative font-mono text-[.62rem] uppercase tracking-[.25em] text-mute">Escanea al pagar para sumar puntos</p>
        <div className="relative mx-auto mt-5 w-fit rounded-[1.6rem] bg-white p-4 shadow-[0_25px_60px_-15px_rgba(255,31,45,.55)]">
          <div className="h-60 w-60 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
          <span className="pointer-events-none absolute inset-3 rounded-2xl" style={{ background: "linear-gradient(180deg, transparent 45%, rgba(255,31,45,.35) 50%, transparent 55%)", backgroundSize: "100% 200%", animation: "scan 2.6s ease-in-out infinite" }} />
          <style>{`@keyframes scan{0%,100%{background-position:0 0}50%{background-position:0 100%}}`}</style>
        </div>
        <p className="relative mt-5 font-mono text-2xl font-bold tracking-[.3em]">{c.code}</p>
        <div className="relative mt-3 flex items-center justify-center gap-2"><LevelBadge level={info.current} size={26} glow /><span className="font-display tracking-[.16em]" style={{ color: info.current.rank === 1 ? "#f5f5f6" : info.current.accent }}>{info.current.name}</span></div>
      </div>
      <p className="mt-5 text-center text-xs text-mute">Tip: sube el brillo de tu pantalla. Para tenerla a la mano, instala la app desde el menú del navegador → “Agregar a pantalla de inicio”.</p>
    </div>
  );
}
