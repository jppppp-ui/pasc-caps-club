import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getCustomerById, getLevels, getSettings, levelInfo } from "@/lib/loyalty";
import { searchCustomers } from "@/lib/search";
import { num, mxn } from "@/lib/format";
import { PageHeader, LevelBadge, LevelPill, Empty, Progress } from "@/components/ui";
import { registerPurchaseAction } from "@/app/actions/admin";
import { PurchaseForm } from "./form";

export const metadata = { title: "Registrar compra" };

export default async function RegistrarCompra({ searchParams }: { searchParams: Promise<{ q?: string; cliente?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const [settings, levels] = await Promise.all([getSettings(), getLevels()]);
  const customer = sp.cliente && /^[0-9a-f-]{36}$/i.test(sp.cliente) ? await getCustomerById(sp.cliente) : null;

  if (!customer) {
    const results = sp.q ? (await searchCustomers({ q: sp.q, status: "activos", pageSize: 12 })).rows : [];
    return (
      <>
        <PageHeader eyebrow="Paso 1 de 2" title="Registrar compra" />
        <form className="panel flex gap-2 p-4">
          <input className="input" name="q" defaultValue={sp.q} placeholder="Busca al cliente por nombre, teléfono o código" autoFocus />
          <button className="btn btn-white">Buscar</button>
          <Link href="/admin/escanear" className="btn btn-ghost">⌗ QR</Link>
        </form>
        <div className="mt-4 grid gap-2">
          {sp.q && results.length === 0 && <Empty title="Sin resultados"><Link href="/admin/clientes/nuevo" className="btn btn-red mt-3">Registrar nuevo cliente</Link></Empty>}
          {results.map((c) => {
            const lv = levelInfo(c.lifetime_points, levels).current;
            return (
              <Link key={c.id} href={`/admin/compra?cliente=${c.id}`} className="panel panel-hover flex items-center gap-4 p-4">
                <LevelBadge level={lv} size={36} />
                <div className="min-w-0 flex-1"><p className="font-semibold">{c.full_name}</p><p className="text-xs text-mute">{c.code} · {c.phone}</p></div>
                <LevelPill level={lv} /><span className="font-display text-2xl">{num(c.points_balance)}</span>
              </Link>
            );
          })}
        </div>
      </>
    );
  }

  const info = levelInfo(customer.lifetime_points, levels);
  return (
    <>
      <PageHeader eyebrow="Paso 2 de 2" title="Registrar compra">
        <Link href="/admin/compra" className="btn btn-ghost">Cambiar cliente</Link>
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {customer.active ? (
          <PurchaseForm action={registerPurchaseAction} customerId={customer.id} moneyPerPoint={settings.money_per_point} balance={customer.points_balance} />
        ) : <Empty title="Cuenta desactivada">Reactiva la cuenta desde el perfil para registrar compras.</Empty>}
        <aside className="panel h-fit p-5">
          <div className="flex items-center gap-3">
            <LevelBadge level={info.current} size={44} />
            <div><p className="font-semibold">{customer.full_name}</p><p className="font-mono text-xs text-mute">{customer.code}</p></div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div><p className="eyebrow">Puntos</p><p className="font-display text-2xl">{num(customer.points_balance)}</p></div>
            <div><p className="eyebrow">Nivel</p><p className="font-display text-2xl" style={{ color: info.current.accent }}>{info.current.name}</p></div>
            <div><p className="eyebrow">Compras</p><p>{num(customer.purchases_count)}</p></div>
            <div><p className="eyebrow">Gastado</p><p>{mxn(customer.total_spent)}</p></div>
          </div>
          <div className="mt-5"><Progress value={info.progress} color={info.current.accent} />
            <p className="mt-2 text-xs text-mute">{info.next ? `Le faltan ${num(info.missing)} pts para ${info.next.name}` : "Nivel máximo alcanzado"}</p></div>
        </aside>
      </div>
    </>
  );
}
