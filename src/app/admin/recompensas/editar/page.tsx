import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { one } from "@/lib/db";
import { getLevels } from "@/lib/loyalty";
import { PageHeader } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/forms";
import { saveRewardAction } from "@/app/actions/admin";

export const metadata = { title: "Editar recompensa" };

export default async function EditarRecompensa({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  await requireAdmin();
  const { id } = await searchParams;
  const r = id && /^[0-9a-f-]{36}$/i.test(id) ? await one("SELECT * FROM rewards WHERE id=$1 AND deleted_at IS NULL", [id]) : null;
  const levels = await getLevels();
  return (
    <>
      <PageHeader eyebrow="Recompensas" title={r ? "Editar recompensa" : "Nueva recompensa"}>
        <Link href="/admin/recompensas" className="btn btn-ghost">← Volver</Link>
      </PageHeader>
      <ActionForm action={saveRewardAction} className="panel grid max-w-3xl gap-4 p-6 sm:grid-cols-2">
        {r && <input type="hidden" name="id" value={r.id} />}
        <label className="field sm:col-span-2"><span>Nombre</span><input className="input" name="name" defaultValue={r?.name} required placeholder="Ej. Descuento de $50 MXN" /></label>
        <label className="field sm:col-span-2"><span>Descripción</span><textarea className="input" rows={3} name="description" defaultValue={r?.description} placeholder="Condiciones, cómo se aplica…" /></label>
        <label className="field"><span>Puntos necesarios</span><input className="input" type="number" min={1} name="points_cost" defaultValue={r?.points_cost} required /></label>
        <label className="field"><span>Nivel mínimo requerido</span>
          <select className="input" name="min_level_rank" defaultValue={r?.min_level_rank ?? 1}>{levels.map((l) => <option key={l.rank} value={l.rank}>{l.name}</option>)}</select></label>
        <label className="field"><span>Fecha de inicio (opcional)</span><input className="input" type="date" name="starts_at" defaultValue={r?.starts_at ?? ""} /></label>
        <label className="field"><span>Fecha de vencimiento (opcional)</span><input className="input" type="date" name="ends_at" defaultValue={r?.ends_at ?? ""} /></label>
        <label className="field"><span>Cantidad disponible</span><input className="input" type="number" min={0} name="stock" defaultValue={r?.stock ?? ""} placeholder="Vacío = sin límite" /></label>
        <label className="field"><span>Imagen (JPG/PNG/WEBP, máx. 3 MB)</span><input className="input file:mr-3 file:rounded-md file:border-0 file:bg-white/10 file:px-3 file:py-1 file:text-white" type="file" name="image" accept="image/jpeg,image/png,image/webp,image/gif" /></label>
        {r?.image_id && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/images/${r.image_id}`} alt="" className="h-28 rounded-lg object-cover sm:col-span-2" />
        )}
        <label className="flex items-center gap-3 text-sm sm:col-span-2"><input type="checkbox" name="active" defaultChecked={r ? r.active : true} className="h-4 w-4 accent-[#e3141d]" /> Activa (visible para los clientes)</label>
        <div className="sm:col-span-2"><SubmitButton>Guardar recompensa</SubmitButton></div>
      </ActionForm>
    </>
  );
}
