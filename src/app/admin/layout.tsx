import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { one } from "@/lib/db";
import { Logo } from "@/components/logo";
import { SideNav, BottomNav, type NavItem } from "@/components/nav";
import { CustomerSearch } from "@/components/customer-search";
import { IChart, ICheck, IFlame, IGear, IGift, IGrid, ILayers, ILogout, IPlus, IScan, ISwap, IUsers } from "@/components/icons";
import { logoutAction } from "@/app/actions/auth";

export const metadata = { title: "Panel administrativo", robots: { index: false } };

const ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: <IGrid />, exact: true },
  { href: "/admin/clientes", label: "Clientes", icon: <IUsers /> },
  { href: "/admin/compra", label: "Registrar compra", icon: <IPlus /> },
  { href: "/admin/escanear", label: "Escanear QR", icon: <IScan /> },
  { href: "/admin/movimientos", label: "Movimientos", icon: <ISwap /> },
  { href: "/admin/canjes", label: "Canjes", icon: <ICheck /> },
  { href: "/admin/niveles", label: "Niveles", icon: <ILayers /> },
  { href: "/admin/recompensas", label: "Recompensas", icon: <IGift /> },
  { href: "/admin/promociones", label: "Promociones", icon: <IFlame /> },
  { href: "/admin/estadisticas", label: "Estadísticas", icon: <IChart /> },
  { href: "/admin/configuracion", label: "Configuración", icon: <IGear /> },
];
const BOTTOM: NavItem[] = [
  { href: "/admin", label: "Inicio", icon: <IGrid />, exact: true },
  { href: "/admin/clientes", label: "Clientes", icon: <IUsers /> },
  { href: "/admin/compra", label: "Compra", icon: <IPlus size={26} />, center: true },
  { href: "/admin/escanear", label: "Escanear", icon: <IScan /> },
];
const MORE = ITEMS.filter((i) => !["/admin", "/admin/clientes", "/admin/compra", "/admin/escanear"].includes(i.href));

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const pending = await one<{ n: number }>("SELECT count(*)::int AS n FROM redemptions WHERE status='pending'");
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-white/[.06] bg-black/30 p-5 backdrop-blur-xl lg:flex" style={{ viewTransitionName: "app-side" }}>
        <Link href="/admin" className="px-1 pt-1"><Logo size="sm" /></Link>
        <p className="mb-6 mt-2 px-1 font-mono text-[.58rem] tracking-[.35em] text-red">PANEL PRIVADO</p>
        <div className="no-scrollbar -mx-1 flex-1 overflow-y-auto px-1"><SideNav items={ITEMS} /></div>
        <div className="mt-4 space-y-3 border-t border-white/[.06] pt-4">
          {(pending?.n ?? 0) > 0 && (
            <Link href="/admin/canjes" className="press flex items-center justify-between rounded-xl border border-red/30 bg-red/10 px-3 py-2.5 text-xs font-bold uppercase tracking-wider">
              Canjes por entregar <span className="pulse-red rounded-full bg-red px-2 py-0.5 font-mono">{pending!.n}</span>
            </Link>
          )}
          <div className="flex items-center gap-3 px-1">
            <span className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/5 font-display text-sm">{user.full_name.split(" ").slice(0, 2).map((w) => w[0]).join("")}</span>
            <div className="min-w-0"><p className="truncate text-sm font-bold">{user.full_name}</p><p className="font-mono text-[.6rem] uppercase tracking-widest text-mute">{user.role === "owner" ? "Propietario" : "Administrador"}</p></div>
          </div>
          <form action={logoutAction}><button className="btn btn-ghost btn-sm w-full"><ILogout size={15} /> Cerrar sesión</button></form>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/[.05] bg-ink/70 px-4 py-2.5 backdrop-blur-2xl sm:px-6 lg:px-10" style={{ viewTransitionName: "app-top" }}>
          <Link href="/admin" className="shrink-0 lg:hidden"><Logo size="sm" club={false} /></Link>
          <div className="min-w-0 flex-1 lg:max-w-xl"><CustomerSearch compact /></div>
          <div className="ml-auto hidden items-center gap-2 lg:flex">
            <Link href="/admin/escanear" className="btn btn-ghost btn-sm"><IScan size={15} /> Escanear</Link>
            <Link href="/admin/compra" className="btn btn-red btn-sm"><IPlus size={15} /> Compra</Link>
          </div>
          {(pending?.n ?? 0) > 0 && (
            <Link href="/admin/canjes" aria-label="Canjes pendientes" className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 lg:hidden">
              <ICheck size={18} /><span className="pulse-red absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-red px-1 font-mono text-[10px] font-bold">{pending!.n}</span>
            </Link>
          )}
        </header>
        <main className="mx-auto max-w-7xl px-4 pb-32 pt-6 sm:px-6 lg:px-10 lg:pb-14 lg:pt-9">{children}</main>
      </div>
      <BottomNav items={BOTTOM} more={MORE} />
    </div>
  );
}
