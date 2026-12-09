import { requireCustomer } from "@/lib/auth";
import { query } from "@/lib/db";
import { getMe } from "@/lib/customer-view";
import { num, fechaHora } from "@/lib/format";
import { LevelBadge, Progress, Stat, Empty } from "@/components/ui";

export const metadata = { title: "Mis puntos" };

export default async function Puntos() {
  const me = await requireCustomer();
  const { c, info, levels, settings } = await getMe(me.customer_id);
  const redemptions = await query<{ id: string; code: string; reward_name: string; points_spent: number; status: string; created_at: string }>(
    "SELECT id, code, reward_name, points_spent, status, created_at FROM redemptions WHERE customer_id=$1 ORDER BY created_at DESC LIMIT 30", [c.id]);
  return (
    <>
      <div className="rise mb-6"><p className="eyebrow">Tu progreso</p><h1 className="font-display text-4xl uppercase">Mis puntos</h1></div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Disponibles" value={num(c.points_balance)} accent />
        <Stat label="Históricos" value={num(c.lifetime_points)} hint="Cuentan para tu nivel" />
        <Stat label="Canjeados" value={num(redemptions.filter((r) => r.status !== "cancelled").reduce((a, r) => a + r.points_spent, 0))} />
        <Stat label="Equivalencia" value={`$${num(settings.money_per_point)}`} hint="MXN = 1 punto" />
      </div>

      <div className="panel mt-5 p-6">
        <p className="mb-5 font-semibold">Camino de niveles</p>
        <div className="space-y-4">
          {levels.map((l) => {
            const reached = c.lifetime_points >= l.min_points;
            const current = l.rank === info.current.rank;
            return (
              <div key={l.rank} className={`flex items-center gap-4 rounded-xl p-3 ${current ? "bg-white/[.04] ring-1" : ""}`} style={current ? { ["--tw-ring-color" as string]: `${l.accent}66` } : undefined}>
                <div className={reached ? "" : "opacity-30 grayscale"}><LevelBadge level={l} size={44} /></div>
                <div className="flex-1">
                  <div className="flex justify-between"><span className="font-display text-xl tracking-widest" style={{ color: reached ? l.accent : undefined }}>{l.name}</span>
                    <span className="text-sm text-mute">{l.min_points === 0 ? "Inicio" : `${num(l.min_points)} pts`}</span></div>
                  <p className="text-xs text-mute">{l.tagline}{current ? " · Tu nivel actual" : reached ? " · Alcanzado" : ""}</p>
                  {current && info.next && <div className="mt-2"><Progress value={info.progress} color={info.next.accent} /><p className="mt-1 text-xs text-mute">{num(info.missing)} pts para {info.next.name}</p></div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel mt-5 p-5">
        <p className="mb-3 font-semibold">Mis canjes</p>
        {redemptions.length === 0 ? <Empty title="Aún no has canjeado recompensas" /> : (
          <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Código</th><th>Recompensa</th><th>Puntos</th><th>Estado</th><th>Fecha</th></tr></thead><tbody>
            {redemptions.map((r) => (
              <tr key={r.id}><td className="font-mono">{r.code}</td><td>{r.reward_name}</td><td>-{num(r.points_spent)}</td>
                <td>{r.status === "pending" ? <span className="badge border-amber-400/40 text-amber-300">Por recoger</span> : r.status === "validated" ? <span className="badge border-emerald-400/40 text-emerald-300">Entregado</span> : <span className="badge text-mute">Cancelado</span>}</td>
                <td className="text-mute">{fechaHora(r.created_at)}</td></tr>
            ))}
          </tbody></table></div>
        )}
      </div>
    </>
  );
}
