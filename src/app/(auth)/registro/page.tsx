import { connection } from "next/server";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/forms";
import { signupAction } from "@/app/actions/auth";
import { getSettings } from "@/lib/loyalty";

export const metadata = { title: "Únete al club" };

export default async function SignupPage() {
  await connection();
  const settings = await getSettings();
  if (!settings.allow_self_signup)
    return (
      <div className="rise">
        <h1 className="font-display text-4xl uppercase">Registro en tienda</h1>
        <p className="mt-3 text-mute">Para unirte a PASC CAPS CLUB pide tu alta en tienda. Te daremos tu acceso al momento.</p>
        <Link href="/login" className="btn btn-ghost mt-6">Ya tengo cuenta</Link>
      </div>
    );
  return (
    <div className="rise">
      <p className="eyebrow mb-2">Membresía gratuita</p>
      <h1 className="font-display text-4xl uppercase">Únete al club</h1>
      <p className="mt-2 text-sm text-mute">Empiezas como MEMBER. Tus puntos se suman en tienda con cada compra.</p>
      <ActionForm action={signupAction} className="mt-8 space-y-4">
        <label className="field"><span>Nombre completo</span><input className="input" name="fullName" required autoComplete="name" /></label>
        <label className="field"><span>Teléfono (10 dígitos)</span><input className="input" name="phone" required inputMode="tel" autoComplete="tel" /></label>
        <label className="field"><span>Correo (opcional)</span><input className="input" name="email" type="email" autoComplete="email" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="field"><span>Contraseña</span><input className="input" name="password" type="password" minLength={8} required autoComplete="new-password" /></label>
          <label className="field"><span>Confirmar</span><input className="input" name="password2" type="password" minLength={8} required autoComplete="new-password" /></label>
        </div>
        <SubmitButton className="btn btn-red w-full">Crear mi cuenta</SubmitButton>
      </ActionForm>
      <p className="mt-8 text-sm text-mute">¿Ya eres miembro? <Link href="/login" className="font-semibold text-white hover:text-red">Inicia sesión</Link></p>
    </div>
  );
}
