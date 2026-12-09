import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { getLevels } from "@/lib/loyalty";
import { fecha } from "@/lib/format";
import { PageHeader, Empty, Flash } from "@/components/ui";
import { PromoCard, type Promo } from "@/components/promo-card";
import { ActionForm, SubmitButton, ConfirmSubmit } from "@/components/forms";
import { deletePromotionAction, togglePromotionAction } from "@/app/actions/admin";

export const metadata = { title: "Promociones" };

export default async function Promociones({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const [levels, promos] = await Promise.all([
    getLevels(),
    query<Promo & { state: string }>(`SELECT p.*, CASE WHEN ends_at < mx_today() THEN 'vencida' WHEN starts_at > mx_today() THEN 'programada'
                                       WHEN NOT active THEN 'inactiva' ELSE 'publicada' END AS state
                                  FROM promotions p WHERE deleted_at IS NULL ORDER BY (ends_at < mx_today()), starts_at DESC`),
  ]);
  const color: Record<string, string> = { publicada: "text-emerald-400", programada: "text-amber-300", inactiva: "text-mute", vencida: "text-red" };
  return (
    <>
      <Flash ok={sp.ok ? "Promoción guardada" : undefined} />
      <PageHeader eyebrow="Promos de la semana" title="Promociones">
        <Link href="/admin/promociones/editar" className="btn btn-red">＋ Nueva promoción</Link>
      </PageHeader>
      <p className="mb-5 text-sm text-mute">Las promociones vencidas se ocultan automáticamente a los clientes. Cada cliente solo ve las promociones de su nivel o inferiores.</p>
      {promos.length === 0 ? <Empty title="Sin promociones publicadas"><Link href="/admin/promociones/editar" className="btn btn-red mt-3">Publicar la primera</Link></Empty> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {promos.map((p) => (
            <div key={p.id} className={p.state === "vencida" || p.state === "inactiva" ? "opacity-60" : ""}>
              <PromoCard p={p} level={levels.find((l) => l.rank === p.min_level_rank)!}>
                <p className={`mt-3 text-xs font-semibold uppercase tracking-widest ${color[p.state]}`}>{p.state} · {fecha(p.starts_at + "T12:00")} → {fecha(p.ends_at + "T12:00")}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/admin/promociones/editar?id=${p.id}`} className="btn btn-ghost btn-sm">Editar</Link>
                  <ActionForm action={togglePromotionAction}><input type="hidden" name="id" value={p.id} /><SubmitButton className="btn btn-ghost btn-sm" pendingText="…">{p.active ? "Pausar" : "Activar"}</SubmitButton></ActionForm>
                  <ActionForm action={deletePromotionAction}><input type="hidden" name="id" value={p.id} /><ConfirmSubmit confirmText="¿Eliminar?">Eliminar</ConfirmSubmit></ActionForm>
                </div>
              </PromoCard>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
