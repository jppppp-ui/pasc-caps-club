import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { one } from "@/lib/db";
import { Logo } from "@/components/logo";
import { SideNav, BottomNav, type NavItem } from "@/components/nav";
import { logoutAction } from "@/app/actions/auth";

export const metadata = { title: "Panel administrativo", robots: { index: false } };

const ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "◧", exact: true },
  { href: "/admin/clientes", label: "Clientes", icon: "◉" },
  { href: "/admin/compra", label: "Registrar compra", icon: "＋" },
  { href: "/admin/escanear", label: "Escanear QR", icon: "⌗" },
  { href: "/admin/movimientos", label: "Movimientos", icon: "⇅" },
  { href: "/admin/canjes", label: "Canjes", icon: "✓" },
  { href: "/admin/niveles", label: "Niveles", icon: "▲" },
  { href: "/admin/recompensas", label: "Recompensas", icon: "◆" },
  { href: "/admin/promociones", label: "Promociones", icon: "✦" },
  { href: "/admin/estadisticas", label: "Estadísticas", icon: "▤" },
  { href: "/admin/configuracion", label: "Configuración", icon: "⚙" },
];
const MOBILE = ITEMS;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const pending = await one<{ n: number }>("SELECT count(*)::int AS n FROM redemptions WHERE status='pending'");
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-white/5 bg-carbon/60 p-4 lg:flex">
        <Link href="/admin" className="mb-1 px-2 pt-2"><Logo size="sm" /></Link>
        <p className="eyebrow mb-6 px-2 !text-[10px] text-red">Panel administrativo</p>
        <SideNav items={ITEMS} />
        <div className="mt-auto space-y-3 border-t border-white/5 pt-4">
          {(pending?.n ?? 0) > 0 && (
            <Link href="/admin/canjes" className="flex items-center justify-between rounded-lg border border-red/30 bg-red/10 px-3 py-2 text-xs font-semibold">
              Canjes pendientes <span className="pulse-red rounded-full bg-red px-2 py-0.5">{pending!.n}</span>
            </Link>
          )}
          <div className="px-2">
            <p className="truncate text-sm font-semibold">{user.full_name}</p>
            <p className="text-xs text-mute">{user.role === "owner" ? "Propietario" : "Administrador"}</p>
          </div>
          <form action={logoutAction}><button className="btn btn-ghost btn-sm w-full">Cerrar sesión</button></form>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/5 bg-ink/80 px-4 py-3 backdrop-blur-xl lg:hidden">
          <Link href="/admin"><Logo size="sm" /></Link>
          <form action={logoutAction}><button className="btn btn-ghost btn-sm">Salir</button></form>
        </header>
        <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10">{children}</main>
      </div>
      <BottomNav items={MOBILE} />
    </div>
  );
}
