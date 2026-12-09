import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getCustomerById, getLevels, getSettings, levelInfo } from "@/lib/loyalty";
import { num, mxn } from "@/lib/format";
import { PageHeader, Empty, Progress } from "@/components/ui";
import { LevelBadge, LevelPill } from "@/components/level-badge";
import { LevelCardPreview } from "@/components/member-card";
import { CustomerSearch } from "@/components/customer-search";
import { IScan } from "@/components/icons";
import { registerPurchaseAction } from "@/app/actions/admin";
import { PurchaseForm } from "./form";

export const metadata = { title: "Registrar compra" };

export default async function RegistrarCompra({ searchParams }: { searchParams: Promise<{ cliente?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const [settings, levels] = await Promise.all([getSettings(), getLevels()]);
  const customer = sp.cliente && /^[0-9a-f-]{36}$/i.test(sp.cliente) ? await getCustomerById(sp.cliente) : null;

  if (!customer) {
    return (
      <>
        <PageHeader eyebrow="Paso 1 de 2 · Cliente" title="Registrar compra" />
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <div className="panel rise p-5 sm:p-6">
            <p className="mb-3 text-sm text-white/70">Escribe el nombre, teléfono o código. Los resultados aparecen mientras escribes.</p>
            <CustomerSearch target="compra" autoFocus />
          </div>
          <div className="grid gap-3 rise rise-2">
            <Link href="/admin/escanear" className="panel panel-hover flex items-center gap-4 p-5">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-red text-white shadow-[0_10px_30px_-8px_rgba(255,31,45,.8)]"><IScan size={22} /></span>
              <span><b className="block font-display text-xl uppercase">Escanear QR</b><span className="text-xs text-mute">Lo más rápido en mostrador</span></span>
            </Link>
            <Link href="/admin/clientes/nuevo" className="panel panel-hover p-5 text-sm"><b className="block font-display text-xl uppercase">Cliente nuevo</b><span className="text-xs text-mute">Regístralo y suma su primera compra</span></Link>
          </div>
        </div>
      </>
    );
  }

  const info = levelInfo(customer.lifetime_points, levels);
  return (
    <>
      <PageHeader eyebrow="Paso 2 de 2 · Importe" title="Registrar compra">
        <Link href="/admin/compra" className="btn btn-ghost btn-sm">Cambiar cliente</Link>
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="order-2 lg:order-1">
          {customer.active ? (
            <PurchaseForm action={registerPurchaseAction} customerId={customer.id} block={settings.money_per_point} perBlock={settings.points_per_block} balance={customer.points_balance} name={customer.full_name} />
          ) : <Empty title="Cuenta desactivada">Reactiva la cuenta desde el perfil para registrar compras.</Empty>}
        </div>
        <aside className="order-1 space-y-3 lg:order-2">
          <div className="panel rise p-5">
            <div className="flex items-center gap-3">
              <LevelBadge level={info.current} size={46} glow />
              <div className="min-w-0"><p className="truncate font-display text-2xl uppercase leading-none">{customer.full_name}</p><p className="mt-1 font-mono text-xs text-mute">{customer.code}</p></div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div><p className="eyebrow">Puntos</p><p className="font-display text-3xl">{num(customer.points_balance)}</p></div>
              <div><p className="eyebrow">Nivel</p><div className="mt-1"><LevelPill level={info.current} /></div></div>
              <div><p className="eyebrow">Compras</p><p className="font-display text-xl">{num(customer.purchases_count)}</p></div>
              <div><p className="eyebrow">Gastado</p><p className="font-display text-xl">{mxn(customer.total_spent)}</p></div>
            </div>
            <div className="mt-5"><Progress value={info.progress} color={info.next?.accent ?? info.current.accent} />
              <p className="mt-2 text-xs text-mute">{info.next ? `Le faltan ${num(info.missing)} pts para ${info.next.name}` : "Nivel máximo alcanzado"}</p></div>
          </div>
          <div className="hidden lg:block rise rise-2"><LevelCardPreview level={info.current} /></div>
        </aside>
      </div>
    </>
  );
}
