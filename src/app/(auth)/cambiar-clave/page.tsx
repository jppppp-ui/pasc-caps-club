import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/forms";
import { changePasswordAction } from "@/app/actions/auth";
import { getSessionUser } from "@/lib/auth";

export const metadata = { title: "Cambiar contraseña" };

export default async function ChangePasswordPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return (
    <div className="rise">
      <p className="eyebrow mb-2">Seguridad</p>
      <h1 className="font-display text-4xl uppercase">Crea tu contraseña</h1>
      <p className="mt-2 text-sm text-mute">
        {user.must_change_password ? "Estás usando una contraseña temporal. Elige una personal para continuar." : "Actualiza tu contraseña."}
      </p>
      <ActionForm action={changePasswordAction} className="mt-8 space-y-4">
        <label className="field"><span>Contraseña actual</span><input className="input" name="current" type="password" required /></label>
        <label className="field"><span>Nueva contraseña</span><input className="input" name="password" type="password" minLength={8} required /></label>
        <label className="field"><span>Confirmar</span><input className="input" name="password2" type="password" minLength={8} required /></label>
        <SubmitButton className="btn btn-red w-full">Guardar</SubmitButton>
      </ActionForm>
    </div>
  );
}
