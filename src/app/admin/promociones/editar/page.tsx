import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { one } from "@/lib/db";
import { getLevels } from "@/lib/loyalty";
import { CATEGORIES, CATEGORY_LABEL } from "@/lib/format";
import { PageHeader } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/forms";
import { savePromotionAction } from "@/app/actions/admin";

export const metadata = { title: "Editar promoción" };

export default async function EditarPromo({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  await requireAdmin();
  const { id } = await searchParams;
  const p = id && /^[0-9a-f-]{36}$/i.test(id) ? await one("SELECT * FROM promotions WHERE id=$1 AND deleted_at IS NULL", [id]) : null;
  const levels = await getLevels();
  const today = await one<{ d: string; w: string }>("SELECT mx_today()::text AS d, (mx_today() + 6)::text AS w");
  return (
    <>
      <PageHeader eyebrow="Promos de la semana" title={p ? "Editar promoción" : "Nueva promoción"}>
        <Link href="/admin/promociones" className="btn btn-ghost">← Volver</Link>
      </PageHeader>
      <ActionForm action={savePromotionAction} className="panel grid max-w-3xl gap-4 p-6 sm:grid-cols-2">
        {p && <input type="hidden" name="id" value={p.id} />}
        <label className="field sm:col-span-2"><span>Título</span><input className="input" name="title" defaultValue={p?.title} required placeholder="Ej. PROMO EXCLUSIVA VIP" /></label>
        <label className="field sm:col-span-2"><span>Descripción</span><textarea className="input" rows={3} name="description" defaultValue={p?.description} placeholder="Ej. 15% de descuento en perfumes seleccionados" /></label>
        <label className="field"><span>Precio anterior (opcional)</span><input className="input" name="old_price" inputMode="decimal" defaultValue={p?.old_price ?? ""} /></label>
        <label className="field"><span>Precio promocional (opcional)</span><input className="input" name="promo_price" inputMode="decimal" defaultValue={p?.promo_price ?? ""} /></label>
        <label className="field"><span>Categoría</span>
          <select className="input" name="category" defaultValue={p?.category ?? "gorras"}>{CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}</select></label>
        <label className="field"><span>Dirigida a</span>
          <select className="input" name="min_level_rank" defaultValue={p?.min_level_rank ?? 1}>
            {levels.map((l) => <option key={l.rank} value={l.rank}>{l.rank === 1 ? "Todos los clientes" : `${l.name} y superiores`}</option>)}
          </select></label>
        <label className="field"><span>Inicio</span><input className="input" type="date" name="starts_at" defaultValue={p?.starts_at ?? today!.d} required /></label>
        <label className="field"><span>Fin</span><input className="input" type="date" name="ends_at" defaultValue={p?.ends_at ?? today!.w} required /></label>
        <label className="field sm:col-span-2"><span>Imagen publicitaria (JPG/PNG/WEBP, máx. 3 MB)</span><input className="input file:mr-3 file:rounded-md file:border-0 file:bg-white/10 file:px-3 file:py-1 file:text-white" type="file" name="image" accept="image/jpeg,image/png,image/webp,image/gif" /></label>
        {p?.image_id && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/images/${p.image_id}`} alt="" className="h-32 rounded-lg object-cover sm:col-span-2" />
        )}
        <label className="flex items-center gap-3 text-sm sm:col-span-2"><input type="checkbox" name="active" defaultChecked={p ? p.active : true} className="h-4 w-4 accent-[#e3141d]" /> Publicada</label>
        <div className="sm:col-span-2"><SubmitButton>Guardar promoción</SubmitButton></div>
      </ActionForm>
    </>
  );
}
