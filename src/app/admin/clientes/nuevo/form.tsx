"use client";
import Link from "next/link";
import { ActionForm, SubmitButton, type FormAction } from "@/components/forms";

export function NewCustomerForm({ action }: { action: FormAction }) {
  return (
    <ActionForm action={action} className="panel max-w-xl space-y-4 p-6" resetOnSuccess
      render={(s) => (
        <>
          {s.error && <p className="text-sm text-red">{s.error}</p>}
          {s.ok && s.data && (
            <div className="rise rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm">
              <p className="font-semibold text-emerald-300">{s.ok}</p>
              <p className="mt-2">Entrega estos datos de acceso al cliente (la contraseña temporal solo se muestra ahora):</p>
              <div className="mt-3 grid grid-cols-2 gap-2 font-mono">
                <span className="text-mute">Usuario</span><span>{String(s.data.phone)}</span>
                <span className="text-mute">Contraseña temporal</span><span className="text-lg text-white">{String(s.data.tempPassword)}</span>
                <span className="text-mute">Código</span><span>{String(s.data.code)}</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={`/admin/compra?cliente=${s.data.id}`} className="btn btn-red btn-sm">Registrar su primera compra</Link>
                <Link href={`/admin/clientes/${s.data.id}`} className="btn btn-ghost btn-sm">Ver perfil</Link>
              </div>
            </div>
          )}
        </>
      )}>
      <label className="field"><span>Nombre completo</span><input className="input" name="fullName" required minLength={3} /></label>
      <label className="field"><span>Teléfono (10 dígitos)</span><input className="input" name="phone" required inputMode="tel" /></label>
      <label className="field"><span>Correo electrónico (opcional)</span><input className="input" name="email" type="email" /></label>
      <SubmitButton>Registrar cliente</SubmitButton>
    </ActionForm>
  );
}
