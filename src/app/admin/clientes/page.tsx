import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { searchCustomers } from "@/lib/search";
import { getLevels, levelInfo } from "@/lib/loyalty";
import { num, mxn, fecha } from "@/lib/format";
import { PageHeader, Empty, Pager, Flash } from "@/components/ui";
import { LevelBadge, LevelPill } from "@/components/level-badge";
import { CustomerSearch } from "@/components/customer-search";
import { Segmented } from "@/components/motion";
import { IPlus, IScan } from "@/components/icons";

export const metadata = { title: "Clientes" };

export default async function Clientes({ searchParams }: { searchParams: Promise<{ q?: string; nivel?: string; estado?: string; p?: string; ok?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const levels = await getLevels();
  const { rows, hasMore, page } = await searchCustomers({ q: sp.q, level: Number(sp.nivel) || undefined, status: sp.estado, page: Number(sp.p) || 1 });
  const qs = (o: Record<string, string | undefined>) => {
    const u = new URLSearchParams(Object.entries({ q: sp.q, nivel: sp.nivel, estado: sp.estado, ...o }).filter(([, v]) => v) as [string, string][]).toString();
    return `/admin/clientes${u ? "?" + u : ""}`;
  };
  const tabs = [{ href: qs({ nivel: undefined }), label: "Todos" }, ...levels.map((l) => ({ href: qs({ nivel: String(l.rank) }), label: l.name }))];
  return (
    <>
      <Flash ok={sp.ok === "eliminado" ? "Cliente eliminado" : undefined} />
      <PageHeader eyebrow="Base de clientes" title="Clientes">
        <Link href="/admin/escanear" className="btn btn-ghost"><IScan size={16} /> Escanear</Link>
        <Link href="/admin/clientes/nuevo" className="btn btn-red"><IPlus size={16} /> Nuevo cliente</Link>
      </PageHeader>
      <div className="rise rise-1 mb-4"><CustomerSearch placeholder="Búsqueda instantánea: nombre, teléfono o código…" /></div>
      <div className="rise rise-2 mb-5 flex flex-wrap items-center justify-between gap-3">
        <Segmented items={tabs} active={Number(sp.nivel) || 0} />
        <div className="flex gap-1.5">
          {[["", "Todos"], ["activos", "Activos"], ["inactivos", "Desactivados"]].map(([v, l]) => (
            <Link key={v} href={qs({ estado: v || undefined })} className={`btn btn-sm ${(sp.estado ?? "") === v ? "btn-white" : "btn-ghost"}`}>{l}</Link>
          ))}
        </div>
      </div>
      {sp.q && <p className="mb-3 text-sm text-mute">Resultados para “{sp.q}” · <Link href={qs({ q: undefined })} className="text-white underline">quitar búsqueda</Link></p>}
      {rows.length === 0 ? (
        <Empty title={sp.q || sp.nivel || sp.estado ? "No hay clientes con esos filtros" : "Aún no hay clientes registrados"}>
          {!sp.q && <Link href="/admin/clientes/nuevo" className="btn btn-red mt-3">Registrar el primero</Link>}
        </Empty>
      ) : (
        <>
          {/* Celular: tarjetas */}
          <div className="grid gap-2 md:hidden">
            {rows.map((c, i) => {
              const lv = levelInfo(c.lifetime_points, levels).current;
              return (
                <Link key={c.id} href={`/admin/clientes/${c.id}`} className={`panel press rise flex items-center gap-3 p-4 ${c.active ? "" : "opacity-50"}`} style={{ ["--d" as string]: `${Math.min(i, 10) * 35}ms` }}>
                  <LevelBadge level={lv} size={38} />
                  <div className="min-w-0 flex-1"><p className="truncate font-bold">{c.full_name}</p><p className="font-mono text-[.62rem] text-mute">{c.code} · {c.phone}</p></div>
                  <div className="text-right"><p className="font-display text-2xl leading-none">{num(c.points_balance)}</p><p className="font-mono text-[.55rem] text-mute">PTS</p></div>
                </Link>
              );
            })}
          </div>
          {/* Computadora: tabla */}
          <div className="panel hidden overflow-x-auto md:block rise rise-3">
            <table className="tbl">
              <thead><tr><th>Cliente</th><th>Código</th><th>Teléfono</th><th>Nivel</th><th>Puntos</th><th>Compras</th><th>Gastado</th><th>Alta</th></tr></thead>
              <tbody>
                {rows.map((c) => {
                  const lv = levelInfo(c.lifetime_points, levels).current;
                  return (
                    <tr key={c.id} className={c.active ? "" : "opacity-50"}>
                      <td><Link href={`/admin/clientes/${c.id}`} className="flex items-center gap-3 font-bold hover:text-red"><LevelBadge level={lv} size={26} />{c.full_name}</Link>{!c.active && <span className="ml-9 text-xs text-red">Desactivado</span>}</td>
                      <td className="font-mono text-xs">{c.code}</td>
                      <td className="text-mute">{c.phone}</td>
                      <td><LevelPill level={lv} /></td>
                      <td className="font-display text-lg">{num(c.points_balance)}</td>
                      <td>{num(c.purchases_count)}</td>
                      <td>{mxn(c.total_spent)}</td>
                      <td className="text-mute">{fecha(c.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
      <Pager page={page} hasMore={hasMore} base={qs({})} />
    </>
  );
}
