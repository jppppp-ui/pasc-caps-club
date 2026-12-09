import { requireAdmin } from "@/lib/auth";
import { getLevels } from "@/lib/loyalty";
import { PageHeader, LevelBadge } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/forms";
import { saveLevelsAction } from "@/app/actions/admin";

export const metadata = { title: "Niveles" };

export default async function Niveles() {
  await requireAdmin();
  const levels = await getLevels();
  return (
    <>
      <PageHeader eyebrow="Programa" title="Los cinco niveles" />
      <p className="mb-6 max-w-2xl text-sm text-mute">
        El nivel se calcula con los <b>puntos históricos ganados</b> (canjear recompensas no hace bajar de nivel). Al cambiar los requisitos,
        todos los clientes se reclasifican al instante. Los beneficios se escriben uno por línea.
      </p>
      <ActionForm action={saveLevelsAction} className="space-y-4">
        {levels.map((l) => (
          <div key={l.rank} className="panel grid gap-4 p-5 lg:grid-cols-[120px_1fr_1fr]">
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl p-3" style={{ background: `linear-gradient(135deg, ${l.color}, #000)` }}>
              <LevelBadge level={l} size={56} />
              <span className="text-xs text-white/60">Nivel {l.rank}</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="field"><span>Nombre</span><input className="input uppercase" name={`name_${l.rank}`} defaultValue={l.name} required maxLength={20} /></label>
              <label className="field"><span>Puntos mínimos</span>
                {l.rank === 1 ? <input className="input" value="0 (al registrarse)" disabled /> : <input className="input" type="number" min={1} name={`min_${l.rank}`} defaultValue={l.min_points} required />}
              </label>
              <label className="field sm:col-span-2"><span>Descripción corta</span><input className="input" name={`tagline_${l.rank}`} defaultValue={l.tagline} maxLength={60} /></label>
              <label className="field"><span>Color base</span><input className="input !h-11 !p-1" type="color" name={`color_${l.rank}`} defaultValue={l.color} /></label>
              <label className="field"><span>Color de acento</span><input className="input !h-11 !p-1" type="color" name={`accent_${l.rank}`} defaultValue={l.accent} /></label>
            </div>
            <label className="field"><span>Beneficios y promociones del nivel</span>
              <textarea className="input min-h-[150px]" name={`benefits_${l.rank}`} defaultValue={l.benefits.join("\n")} /></label>
          </div>
        ))}
        <div className="sticky bottom-20 lg:bottom-4 z-10 flex justify-end"><SubmitButton className="btn btn-red px-8 shadow-2xl">Guardar niveles</SubmitButton></div>
      </ActionForm>
    </>
  );
}
