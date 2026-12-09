import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { getMe } from "@/lib/customer-view";
import { fecha } from "@/lib/format";
import { ActionForm, SubmitButton } from "@/components/forms";
import { LevelBadge } from "@/components/level-badge";
import { Reveal } from "@/components/motion";
import { IClock, ILogout, ISpark, IQr, ILock } from "@/components/icons";
import { updateEmailAction } from "@/app/actions/customer";
import { logoutAction } from "@/app/actions/auth";

export const metadata = { title: "Mi perfil" };

export default async function Perfil() {
  const me = await requireCustomer();
  const { c, info } = await getMe(me.customer_id);
  const initials = c.full_name.split(" ").slice(0, 2).map((w) => w[0]).join("");
  return (
    <div className="mx-auto max-w-2xl">
      <div className="rise mb-8 flex items-center gap-5">
        <div className="relative grid h-20 w-20 place-items-center rounded-full border-2 font-display text-3xl" style={{ borderColor: info.current.accent, boxShadow: `0 0 40px -6px ${info.current.accent}` }}>
          {initials}
          <span className="absolute -bottom-1 -right-1"><LevelBadge level={info.current} size={30} /></span>
        </div>
        <div className="min-w-0">
          <p className="eyebrow">Miembro desde {fecha(c.created_at)}</p>
          <h1 className="truncate font-display text-4xl uppercase leading-none">{c.full_name}</h1>
          <p className="mt-1 font-mono text-xs tracking-[.2em] text-white/60">{c.code} · {info.current.name}</p>
        </div>
      </div>

      <Reveal>
        <div className="panel divide-y divide-white/5 overflow-hidden">
          {[
            { href: "/app/puntos", icon: <ISpark />, t: "Mis puntos y niveles", d: "Tu camino en el club y tus canjes" },
            { href: "/app/historial", icon: <IClock />, t: "Mi historial", d: "Compras y movimientos de puntos" },
            { href: "/app/tarjeta", icon: <IQr />, t: "Mi tarjeta y QR", d: "Muéstrala al pagar" },
            { href: "/cambiar-clave", icon: <ILock />, t: "Cambiar contraseña", d: "Mantén tu cuenta segura" },
          ].map((it) => (
            <Link key={it.href} href={it.href} className="group flex items-center gap-4 px-5 py-4 transition hover:bg-white/[.03] active:bg-white/[.05]">
              <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[.04] text-white/80 transition group-hover:text-red">{it.icon}</span>
              <span className="flex-1"><span className="block font-bold">{it.t}</span><span className="text-xs text-mute">{it.d}</span></span>
              <span className="text-white/30 transition group-hover:translate-x-1 group-hover:text-white">→</span>
            </Link>
          ))}
        </div>
      </Reveal>

      <Reveal delay={80}>
        <div className="panel mt-5 grid gap-4 p-5 sm:grid-cols-2">
          {[["Nombre", c.full_name], ["Teléfono", c.phone], ["Código de cliente", c.code], ["Nivel", info.current.name]].map(([k, v]) => (
            <div key={k}><p className="eyebrow">{k}</p><p className="mt-1 font-semibold">{v}</p></div>
          ))}
        </div>
        <p className="mt-2 px-1 text-xs text-mute">Para corregir tu nombre o teléfono, pídelo en tienda.</p>
      </Reveal>

      <Reveal delay={120}>
        <ActionForm action={updateEmailAction} className="panel mt-5 space-y-3 p-5">
          <label className="field"><span>Correo electrónico (opcional)</span><input className="input" type="email" name="email" defaultValue={c.email ?? ""} /></label>
          <SubmitButton className="btn btn-white">Guardar correo</SubmitButton>
        </ActionForm>
      </Reveal>

      <form action={logoutAction} className="mt-6"><button className="btn btn-ghost w-full"><ILogout size={16} /> Cerrar sesión</button></form>
    </div>
  );
}
