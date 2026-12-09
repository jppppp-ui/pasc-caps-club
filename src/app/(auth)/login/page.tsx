import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/forms";
import { loginAction } from "@/app/actions/auth";
import { getSessionUser } from "@/lib/auth";
import { getSettings } from "@/lib/loyalty";

export const metadata = { title: "Iniciar sesión" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; e?: string }> }) {
  const { next, e } = await searchParams;
  const user = await getSessionUser();
  if (user) redirect(user.role === "customer" ? "/app" : "/admin");
  const settings = await getSettings();
  return (
    <div className="rise">
      <p className="eyebrow mb-2">Bienvenido</p>
      <h1 className="font-display text-4xl uppercase">Iniciar sesión</h1>
      <p className="mt-2 text-sm text-mute">Clientes y administradores entran por aquí.</p>
      {e === "inactiva" && <p className="mt-4 text-sm text-red">Tu cuenta está desactivada. Contacta a PASC CAPS.</p>}
      <ActionForm action={loginAction} className="mt-8 space-y-4">
        <input type="hidden" name="next" value={next ?? ""} />
        <label className="field"><span>Teléfono o correo</span>
          <input className="input" name="identifier" autoComplete="username" required placeholder="10 dígitos o correo" /></label>
        <label className="field"><span>Contraseña</span>
          <input className="input" name="password" type="password" autoComplete="current-password" required /></label>
        <SubmitButton className="btn btn-red w-full">Entrar</SubmitButton>
      </ActionForm>
      {settings.allow_self_signup && (
        <p className="mt-8 text-sm text-mute">¿Aún no eres miembro? <Link href="/registro" className="font-semibold text-white hover:text-red">Únete al club</Link></p>
      )}
      <p className="mt-3 text-xs text-mute">¿Olvidaste tu contraseña? Pide en tienda que te generen una nueva.</p>
    </div>
  );
}
