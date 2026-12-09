import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { getLevels } from "@/lib/loyalty";
import { num, fecha } from "@/lib/format";
import { PageHeader, Empty, Flash } from "@/components/ui";
import { ActionForm, SubmitButton, ConfirmSubmit } from "@/components/forms";
import { deleteRewardAction, toggleRewardAction } from "@/app/actions/admin";

export const metadata = { title: "Recompensas" };

type Reward = { id: string; name: string; description: string; image_id: string | null; points_cost: number; min_level_rank: number; starts_at: string | null; ends_at: string | null; stock: number | null; active: boolean; redeemed: number; expired: boolean };

export default async function Recompensas({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const [levels, rewards] = await Promise.all([
    getLevels(),
    query<Reward>(`SELECT r.*, (SELECT count(*) FROM redemptions x WHERE x.reward_id = r.id AND x.status <> 'cancelled')::int AS redeemed,
                          (r.ends_at IS NOT NULL AND r.ends_at < mx_today()) AS expired
                     FROM rewards r WHERE deleted_at IS NULL ORDER BY active DESC, points_cost`),
  ]);
  const lvl = (rank: number) => levels.find((l) => l.rank === rank)!;
  return (
    <>
      <Flash ok={sp.ok ? "Recompensa guardada" : undefined} />
      <PageHeader eyebrow="Catálogo" title="Recompensas">
        <Link href="/admin/canjes" className="btn btn-ghost">Validar canjes</Link>
        <Link href="/admin/recompensas/editar" className="btn btn-red">＋ Nueva recompensa</Link>
      </PageHeader>
      {rewards.length === 0 ? (
        <Empty title="Aún no hay recompensas">Crea recompensas como “Descuento de $50”, “Envío gratis” o “Regalo exclusivo VIP”. <br /><Link href="/admin/recompensas/editar" className="btn btn-red mt-4">Crear la primera</Link></Empty>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rewards.map((r) => {
            const l = lvl(r.min_level_rank);
            return (
              <div key={r.id} className={`panel overflow-hidden ${r.active && !r.expired ? "" : "opacity-60"}`}>
                <div className="relative aspect-[16/9] bg-gradient-to-br from-graphite to-ink">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.image_id ? <img src={`/api/images/${r.image_id}`} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center font-display text-5xl text-white/10">◆</div>}
                  <span className="badge absolute left-3 top-3 bg-black/70" style={{ color: l.accent, borderColor: `${l.accent}66` }}>{l.name}+</span>
                  <span className="absolute right-3 top-3 rounded-full bg-red px-3 py-1 font-display text-lg">{num(r.points_cost)} pts</span>
                </div>
                <div className="p-4">
                  <p className="font-semibold">{r.name}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-mute">{r.description || "—"}</p>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mute">
                    <span>{r.stock === null ? "Sin límite" : `${num(r.stock)} disponibles`}</span>
                    <span>{num(r.redeemed)} canjes</span>
                    {(r.starts_at || r.ends_at) && <span>{r.starts_at ? fecha(r.starts_at + "T12:00") : "…"} → {r.ends_at ? fecha(r.ends_at + "T12:00") : "…"}</span>}
                    <span className={r.active && !r.expired ? "text-emerald-400" : "text-red"}>{r.expired ? "Vencida" : r.active ? "Activa" : "Inactiva"}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href={`/admin/recompensas/editar?id=${r.id}`} className="btn btn-ghost btn-sm">Editar</Link>
                    <ActionForm action={toggleRewardAction}><input type="hidden" name="id" value={r.id} /><SubmitButton className="btn btn-ghost btn-sm" pendingText="…">{r.active ? "Desactivar" : "Activar"}</SubmitButton></ActionForm>
                    <ActionForm action={deleteRewardAction}><input type="hidden" name="id" value={r.id} /><ConfirmSubmit confirmText="¿Eliminar?">Eliminar</ConfirmSubmit></ActionForm>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
