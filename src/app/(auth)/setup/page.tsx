import { connection } from "next/server";
import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/forms";
import { setupOwnerAction } from "@/app/actions/auth";
import { one } from "@/lib/db";

export const metadata = { title: "Instalación" };

export default async function SetupPage() {
  await connection();
  const owner = await one("SELECT 1 FROM users WHERE role = 'owner'");
  if (owner) redirect("/login");
  return (
    <div className="rise">
      <p className="eyebrow mb-2">Primer acceso</p>
      <h1 className="font-display text-4xl uppercase">Cuenta del propietario</h1>
      <p className="mt-2 text-sm text-mute">Este paso solo aparece una vez. Necesitas la clave de instalación (variable SETUP_KEY).</p>
      <ActionForm action={setupOwnerAction} className="mt-8 space-y-4">
        <label className="field"><span>Clave de instalación</span><input className="input" name="key" type="password" required /></label>
        <label className="field"><span>Nombre</span><input className="input" name="fullName" required /></label>
        <label className="field"><span>Correo</span><input className="input" name="email" type="email" required /></label>
        <label className="field"><span>Contraseña (mín. 10)</span><input className="input" name="password" type="password" minLength={10} required /></label>
        <SubmitButton className="btn btn-red w-full">Crear propietario</SubmitButton>
      </ActionForm>
    </div>
  );
}
