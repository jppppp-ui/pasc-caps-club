import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { searchCustomers } from "@/lib/search";
import { getLevels, levelInfo } from "@/lib/loyalty";
import { num, mxn, fecha } from "@/lib/format";
import { PageHeader, Empty, LevelPill, Pager, Flash } from "@/components/ui";

export const metadata = { title: "Clientes" };

export default async function Clientes({ searchParams }: { searchParams: Promise<{ q?: string; nivel?: string; estado?: string; p?: string; ok?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const levels = await getLevels();
  const { rows, hasMore, page } = await searchCustomers({ q: sp.q, level: Number(sp.nivel) || undefined, status: sp.estado, page: Number(sp.p) || 1 });
  const qs = new URLSearchParams(Object.entries({ q: sp.q ?? "", nivel: sp.nivel ?? "", estado: sp.estado ?? "" }).filter(([, v]) => v)).toString();
  return (
    <>
      <Flash ok={sp.ok === "eliminado" ? "Cliente eliminado" : undefined} />
      <PageHeader eyebrow="Base de clientes" title="Clientes">
        <Link href="/admin/escanear" className="btn btn-ghost">⌗ Escanear</Link>
        <Link href="/admin/clientes/nuevo" className="btn btn-red">＋ Nuevo cliente</Link>
      </PageHeader>
      <form className="panel mb-4 grid gap-3 p-4 sm:grid-cols-[1fr_180px_160px_auto]">
        <input className="input" name="q" defaultValue={sp.q} placeholder="Buscar por nombre, teléfono o código (PCC-…)" autoFocus />
        <select className="input" name="nivel" defaultValue={sp.nivel ?? ""}>
          <option value="">Todos los niveles</option>
          {levels.map((l) => <option key={l.rank} value={l.rank}>{l.name}</option>)}
        </select>
        <select className="input" name="estado" defaultValue={sp.estado ?? ""}>
          <option value="">Todos</option><option value="activos">Activos</option><option value="inactivos">Desactivados</option>
        </select>
        <button className="btn btn-white">Buscar</button>
      </form>
      {rows.length === 0 ? (
        <Empty title={sp.q || sp.nivel || sp.estado ? "No hay clientes con esos filtros" : "Aún no hay clientes registrados"}>
          {!sp.q && <Link href="/admin/clientes/nuevo" className="btn btn-red mt-3">Registrar el primero</Link>}
        </Empty>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Cliente</th><th>Código</th><th>Teléfono</th><th>Nivel</th><th>Puntos</th><th>Compras</th><th>Gastado</th><th>Alta</th></tr></thead>
            <tbody>
              {rows.map((c) => {
                const lv = levelInfo(c.lifetime_points, levels).current;
                return (
                  <tr key={c.id} className={c.active ? "" : "opacity-50"}>
                    <td><Link href={`/admin/clientes/${c.id}`} className="font-semibold hover:text-red">{c.full_name}</Link>{!c.active && <span className="ml-2 text-xs text-red">Desactivado</span>}</td>
                    <td className="font-mono text-xs">{c.code}</td>
                    <td className="text-mute">{c.phone}</td>
                    <td><LevelPill level={lv} /></td>
                    <td className="font-semibold">{num(c.points_balance)}</td>
                    <td>{num(c.purchases_count)}</td>
                    <td>{mxn(c.total_spent)}</td>
                    <td className="text-mute">{fecha(c.created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} hasMore={hasMore} base={`/admin/clientes${qs ? "?" + qs : ""}`} />
    </>
  );
}
