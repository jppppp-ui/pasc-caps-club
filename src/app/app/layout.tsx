import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { query, one } from "@/lib/db";
import { getMe } from "@/lib/customer-view";
import { Logo } from "@/components/logo";
import { LevelBadge } from "@/components/ui";
import { SideNav, BottomNav, type NavItem } from "@/components/nav";
import { NotificationBell } from "@/components/notifications";
import { LevelUpCelebration } from "@/components/level-up";
import { logoutAction } from "@/app/actions/auth";
import { markLevelSeenAction, markNotificationsReadAction } from "@/app/actions/customer";

export const metadata = { title: "Mi cuenta" };

const ITEMS: NavItem[] = [
  { href: "/app", label: "Inicio", icon: "⌂", exact: true },
  { href: "/app/tarjeta", label: "Mi tarjeta", icon: "▭" },
  { href: "/app/puntos", label: "Mis puntos", icon: "◎" },
  { href: "/app/recompensas", label: "Recompensas", icon: "◆" },
  { href: "/app/promociones", label: "Promos", icon: "✦" },
  { href: "/app/historial", label: "Historial", icon: "≡" },
  { href: "/app/perfil", label: "Perfil", icon: "◉" },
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
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-white/5 bg-carbon/60 p-4 lg:flex">
        <Link href="/app" className="mb-8 px-2 pt-2"><Logo size="sm" /></Link>
        <SideNav items={ITEMS} />
        <div className="mt-auto border-t border-white/5 pt-4">
          <div className="mb-3 flex items-center gap-2 px-2"><LevelBadge level={info.current} size={28} /><div className="min-w-0"><p className="truncate text-sm font-semibold">{c.full_name}</p><p className="text-xs" style={{ color: info.current.accent }}>{info.current.name}</p></div></div>
          <form action={logoutAction}><button className="btn btn-ghost btn-sm w-full">Cerrar sesión</button></form>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/5 bg-ink/80 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-10">
          <Link href="/app" className="lg:hidden"><Logo size="sm" /></Link>
          <p className="hidden text-sm text-mute lg:block">Comprar tiene recompensas</p>
          <NotificationBell items={notes} unread={unread?.n ?? 0} markRead={markNotificationsReadAction} />
        </header>
        <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8">{children}</main>
      </div>
      <BottomNav items={ITEMS} />
      <LevelUpCelebration level={info.current} seenRank={c.level_seen_rank} markSeen={markLevelSeenAction} badge={<LevelBadge level={info.current} size={140} />} />
    </div>
  );
}
