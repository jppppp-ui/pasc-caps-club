import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { query, one } from "@/lib/db";
import { getMe } from "@/lib/customer-view";
import { Logo } from "@/components/logo";
import { LevelBadge } from "@/components/level-badge";
import { LevelCardPreview } from "@/components/member-card";
import { SideNav, BottomNav, type NavItem } from "@/components/nav";
import { NotificationBell } from "@/components/notifications";
import { LevelUpCelebration } from "@/components/level-up";
import { IClock, IFlame, IGift, IHome, ILogout, IQr, ISpark, IUser } from "@/components/icons";
import { logoutAction } from "@/app/actions/auth";
import { markLevelSeenAction, markNotificationsReadAction } from "@/app/actions/customer";

export const metadata = { title: "Mi cuenta" };

const SIDE: NavItem[] = [
  { href: "/app", label: "Inicio", icon: <IHome />, exact: true },
  { href: "/app/tarjeta", label: "Mi tarjeta", icon: <IQr /> },
  { href: "/app/puntos", label: "Mis puntos", icon: <ISpark /> },
  { href: "/app/recompensas", label: "Recompensas", icon: <IGift /> },
  { href: "/app/promociones", label: "Promociones", icon: <IFlame /> },
  { href: "/app/historial", label: "Mi historial", icon: <IClock /> },
  { href: "/app/perfil", label: "Mi perfil", icon: <IUser /> },
];
const BOTTOM: NavItem[] = [
  { href: "/app", label: "Inicio", icon: <IHome />, exact: true },
  { href: "/app/recompensas", label: "Premios", icon: <IGift /> },
  { href: "/app/tarjeta", label: "Tarjeta", icon: <IQr size={24} />, center: true },
  { href: "/app/promociones", label: "Promos", icon: <IFlame /> },
  { href: "/app/perfil", label: "Perfil", icon: <IUser /> },
];

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const me = await requireCustomer();
  const { c, info } = await getMe(me.customer_id);
  const [notes, unread] = await Promise.all([
    query<{ id: number; type: string; title: string; body: string; read_at: string | null; created_at: string }>(
      "SELECT id, type, title, body, read_at, created_at FROM notifications WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 20", [me.customer_id]),
    one<{ n: number }>("SELECT count(*)::int AS n FROM notifications WHERE customer_id = $1 AND read_at IS NULL", [me.customer_id]),
  ]);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-white/[.06] bg-black/30 p-5 backdrop-blur-xl lg:flex" style={{ viewTransitionName: "app-side" }}>
        <Link href="/app" className="mb-8 px-1 pt-1"><Logo size="sm" /></Link>
        <SideNav items={SIDE} />
        <div className="mt-auto space-y-3">
          <Link href="/app/puntos" className="panel panel-hover block p-3">
            <div className="flex items-center gap-3">
              <LevelBadge level={info.current} size={34} glow />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{c.full_name}</p>
                <p className="font-mono text-[.62rem] tracking-[.2em]" style={{ color: info.current.rank === 1 ? "#f5f5f6" : info.current.accent }}>{info.current.name}</p>
              </div>
            </div>
          </Link>
          <form action={logoutAction}><button className="btn btn-ghost btn-sm w-full"><ILogout size={16} /> Cerrar sesión</button></form>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/[.05] bg-ink/70 px-4 py-2.5 backdrop-blur-2xl sm:px-6 lg:px-10" style={{ viewTransitionName: "app-top" }}>
          <Link href="/app" className="lg:hidden"><Logo size="sm" /></Link>
          <p className="hidden font-mono text-[.65rem] uppercase tracking-[.3em] text-white/40 lg:block">No es solamente comprar · Es pertenecer</p>
          <div className="flex items-center gap-2">
            <Link href="/app/puntos" className="press hidden items-center gap-2 rounded-full border border-white/10 bg-white/[.04] py-1.5 pl-2 pr-3 sm:flex">
              <LevelBadge level={info.current} size={22} />
              <span className="font-display text-base">{new Intl.NumberFormat("es-MX").format(c.points_balance)}</span>
              <span className="font-mono text-[.55rem] tracking-widest text-mute">PTS</span>
            </Link>
            <NotificationBell items={notes} unread={unread?.n ?? 0} markRead={markNotificationsReadAction} />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:px-10 lg:pb-14 lg:pt-8">{children}</main>
      </div>
      <BottomNav items={BOTTOM} />
      <LevelUpCelebration level={info.current} seenRank={c.level_seen_rank} markSeen={markLevelSeenAction} card={<LevelCardPreview level={info.current} />} />
    </div>
  );
}
