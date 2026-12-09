import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { getSettings } from "@/lib/loyalty";
import { getLogoId } from "@/lib/brand";
import { fechaHora, mxn } from "@/lib/format";
import { PageHeader } from "@/components/ui";
import { ActionForm, SubmitButton, ConfirmSubmit } from "@/components/forms";
import { createAdminAction, removeLogoAction, saveSettingsAction, setAdminActiveAction, uploadLogoAction } from "@/app/actions/admin";

export const metadata = { title: "Configuración" };

export default async function Configuracion() {
  const user = await requireAdmin();
  const owner = user.role === "owner";
  const [s, logoId, admins] = await Promise.all([
    getSettings(), getLogoId(),
    query<{ id: string; full_name: string; email: string; role: string; active: boolean; last_login_at: string | null }>(
      "SELECT id, full_name, email, role, active, last_login_at FROM users WHERE role IN ('owner','admin') ORDER BY role DESC, created_at"),
  ]);
  return (
    <>
      <PageHeader eyebrow="Sistema" title="Configuración">
        <Link href="/cambiar-clave" className="btn btn-ghost">Cambiar mi contraseña</Link>
      </PageHeader>
      {!owner && <p className="mb-4 rounded-xl border border-white/10 px-4 py-3 text-sm text-mute">Solo el propietario puede modificar esta sección. Tú puedes consultarla.</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="panel p-6">
          <p className="eyebrow mb-1">Puntos</p>
          <p className="mb-4 font-semibold">Equivalencias y programa</p>
          <ActionForm action={saveSettingsAction} className="space-y-4">
            <fieldset disabled={!owner} className="space-y-4">
              <div>
                <p className="field"><span>Regla de puntos</span></p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-white/70">Por cada</span>
                  <span className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40">$</span><input className="input w-32 !pl-7" type="number" step="0.01" min="1" name="money_per_point" defaultValue={s.money_per_point} required aria-label="Importe en MXN" /></span>
                  <span className="text-white/70">MXN, el cliente recibe</span>
                  <input className="input w-24" type="number" step="1" min="1" max="1000" name="points_per_block" defaultValue={s.points_per_block} required aria-label="Puntos" />
                  <span className="text-white/70">puntos</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[100, 500, 1000, 2000].map((a) => (
                    <div key={a} className="rounded-xl border border-white/10 bg-white/[.03] px-3 py-2 text-center"><p className="font-mono text-[.62rem] text-mute">{mxn(a)}</p><p className="font-display text-xl text-red">{Math.floor((a * s.points_per_block) / s.money_per_point + 1e-9)} pts</p></div>
                  ))}
                </div>
                <p className="mt-2 text-xs text-mute">Ejemplos con la regla guardada. El cambio aplica a compras nuevas; las compras anteriores conservan los puntos que ya dieron.</p>
              </div>
              <label className="field"><span>Aviso “cerca de una recompensa” al alcanzar el (%)</span><input className="input" type="number" min="50" max="99" name="near_reward_percent" defaultValue={s.near_reward_percent} required /></label>
              <label className="field"><span>Eslogan</span><input className="input" name="slogan" defaultValue={s.slogan} required maxLength={60} /></label>
              <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="allow_self_signup" defaultChecked={s.allow_self_signup} className="h-4 w-4 accent-[#e3141d]" /> Permitir que los clientes se registren solos desde la web</label>
              {owner && <SubmitButton>Guardar configuración</SubmitButton>}
            </fieldset>
          </ActionForm>
        </section>

        <section className="panel p-6">
          <p className="eyebrow mb-1">Marca</p>
          <p className="mb-4 font-semibold">Logo</p>
          <div className="mb-4 flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoId ? `/api/images/${logoId}` : "/brand/logo-256.png"} alt="Logo actual" className="h-20 w-20 rounded-full object-contain" />
            <p className="text-sm text-mute">{logoId ? "Logo personalizado subido desde el panel." : "Emblema oficial PASC CAPS incluido en la app."} Se usa en la web, la tarjeta digital y el panel.</p>
          </div>
          {owner && (
            <div className="flex flex-wrap items-start gap-2">
              <ActionForm action={uploadLogoAction} className="flex flex-wrap gap-2">
                <input type="file" name="logo" accept="image/png,image/webp,image/jpeg" className="input max-w-xs file:mr-3 file:rounded-md file:border-0 file:bg-white/10 file:px-3 file:py-1 file:text-white" required />
                <SubmitButton className="btn btn-white">Subir logo</SubmitButton>
              </ActionForm>
              {logoId && <ActionForm action={removeLogoAction}><ConfirmSubmit confirmText="¿Restaurar?">Usar emblema original</ConfirmSubmit></ActionForm>}
            </div>
          )}
        </section>

        <section className="panel p-6 lg:col-span-2">
          <p className="eyebrow mb-1">Accesos</p>
          <p className="mb-4 font-semibold">Administradores autorizados</p>
          <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Último acceso</th><th></th></tr></thead><tbody>
            {admins.map((a) => (
              <tr key={a.id} className={a.active ? "" : "opacity-50"}>
                <td className="font-semibold">{a.full_name}</td><td className="text-mute">{a.email}</td><td>{a.role === "owner" ? "Propietario" : "Administrador"}</td>
                <td className="text-mute">{a.last_login_at ? fechaHora(a.last_login_at) : "Nunca"}</td>
                <td>{owner && a.role === "admin" && (
                  <ActionForm action={setAdminActiveAction}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="active" value={a.active ? "false" : "true"} />
                    <ConfirmSubmit confirmText={a.active ? "¿Revocar acceso?" : "¿Reactivar?"}>{a.active ? "Revocar acceso" : "Reactivar"}</ConfirmSubmit></ActionForm>
                )}</td>
              </tr>
            ))}
          </tbody></table></div>
          {owner && (
            <ActionForm action={createAdminAction} className="mt-5 grid gap-3 border-t border-white/5 pt-5 sm:grid-cols-[1fr_1fr_auto]" resetOnSuccess>
              <input className="input" name="fullName" placeholder="Nombre del administrador" required />
              <input className="input" name="email" type="email" placeholder="Correo" required />
              <SubmitButton className="btn btn-white">Agregar administrador</SubmitButton>
            </ActionForm>
          )}
        </section>

        <section className="panel p-6 lg:col-span-2">
          <p className="eyebrow mb-1">Seguridad de la información</p>
          <p className="mb-2 font-semibold">Copias de seguridad</p>
          <p className="mb-4 max-w-3xl text-sm text-mute">
            Descarga un respaldo completo (clientes, compras, puntos, canjes, recompensas, promociones e imágenes) en formato JSON. Guárdalo en un lugar seguro;
            se puede restaurar con <code className="text-white">npm run db:restore</code>. Además, el historial de puntos no se puede borrar ni editar, y los clientes y recompensas se desactivan en lugar de eliminarse.
          </p>
          {owner ? <a href="/api/backup" className="btn btn-white">Descargar respaldo completo</a> : <p className="text-sm text-mute">Solo el propietario puede descargar respaldos.</p>}
        </section>
      </div>
    </>
  );
}
