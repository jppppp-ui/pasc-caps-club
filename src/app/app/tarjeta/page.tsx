import { requireCustomer } from "@/lib/auth";
import { getMe } from "@/lib/customer-view";
import { MemberCard, qrSvg } from "@/components/member-card";
import { LevelBadge } from "@/components/ui";

export const metadata = { title: "Mi tarjeta" };

export default async function Tarjeta() {
  const me = await requireCustomer();
  const { c, info } = await getMe(me.customer_id);
  const svg = await qrSvg(`PASCCLUB:${c.code}`);
  return (
    <div className="mx-auto max-w-md">
      <div className="rise mb-6 text-center"><p className="eyebrow">PASC CAPS CLUB</p><h1 className="font-display text-4xl uppercase">Mi tarjeta</h1></div>
      <div className="rise rise-1"><MemberCard name={c.full_name} code={c.code} level={info.current} points={c.points_balance} since={c.created_at} showQr={false} /></div>
      <div className="panel rise rise-2 mt-5 p-6 text-center">
        <p className="text-sm text-mute">Muestra este código al pagar para sumar tus puntos</p>
        <div className="mx-auto mt-4 w-fit rounded-2xl bg-white p-4"><div className="h-56 w-56 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} /></div>
        <p className="mt-4 font-mono text-2xl tracking-[.3em]">{c.code}</p>
        <div className="mt-4 flex items-center justify-center gap-2"><LevelBadge level={info.current} size={28} /><span className="font-display tracking-widest" style={{ color: info.current.accent }}>{info.current.name}</span></div>
      </div>
      <p className="mt-4 text-center text-xs text-mute">Consejo: instala PASC CAPS CLUB en tu celular desde el menú del navegador → “Agregar a pantalla de inicio”.</p>
    </div>
  );
}
