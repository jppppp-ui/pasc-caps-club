import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { getMe } from "@/lib/customer-view";
import { fecha } from "@/lib/format";
import { ActionForm, SubmitButton } from "@/components/forms";
import { updateEmailAction } from "@/app/actions/customer";
import { logoutAction } from "@/app/actions/auth";

export const metadata = { title: "Mi perfil" };

export default async function Perfil() {
  const me = await requireCustomer();
  const { c, info } = await getMe(me.customer_id);
  return (
    <div className="max-w-2xl">
      <div className="rise mb-6"><p className="eyebrow">Tu cuenta</p><h1 className="font-display text-4xl uppercase">Mi perfil</h1></div>
      <div className="panel grid gap-4 p-6 sm:grid-cols-2">
        {[["Nombre", c.full_name], ["Teléfono", c.phone], ["Código de cliente", c.code], ["Miembro desde", fecha(c.created_at)], ["Nivel", info.current.name]].map(([k, v]) => (
          <div key={k}><p className="eyebrow">{k}</p><p className="mt-1 font-semibold">{v}</p></div>
        ))}
      </div>
      <p className="mt-2 text-xs text-mute">Para corregir tu nombre o teléfono, pídelo en tienda.</p>
      <ActionForm action={updateEmailAction} className="panel mt-5 space-y-3 p-6">
        <label className="field"><span>Correo electrónico (opcional)</span><input className="input" type="email" name="email" defaultValue={c.email ?? ""} /></label>
        <SubmitButton className="btn btn-white">Guardar correo</SubmitButton>
      </ActionForm>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/cambiar-clave" className="btn btn-ghost">Cambiar contraseña</Link>
        <form action={logoutAction}><button className="btn btn-ghost">Cerrar sesión</button></form>
      </div>
    </div>
  );
}
