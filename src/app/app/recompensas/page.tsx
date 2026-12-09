import { requireCustomer } from "@/lib/auth";
import { getMe, visibleRewards } from "@/lib/customer-view";
import { num } from "@/lib/format";
import { Empty, PageHeader } from "@/components/ui";
import { RewardCard, rewardState } from "@/components/reward-card";
import { CountUp, Reveal } from "@/components/motion";

export const metadata = { title: "Recompensas" };

const GROUPS = [
  { key: "ready", title: "Disponibles para ti", hint: "Canjéalas ahora" },
  { key: "progress", title: "Casi tuyas", hint: "Te faltan pocos puntos" },
  { key: "level", title: "Bloqueadas", hint: "Se desbloquean al subir de nivel" },
  { key: "soldout", title: "Agotadas", hint: "Vuelve pronto" },
] as const;

export default async function Recompensas() {
  const me = await requireCustomer();
  const { c, info, levels } = await getMe(me.customer_id);
  const rewards = await visibleRewards();
  const by = (k: string) => rewards.filter((r) => rewardState(r, c.points_balance, info.current.rank) === k);
  return (
    <>
      <PageHeader eyebrow="Canjea tus puntos" title="Recompensas">
        <div className="panel flex items-baseline gap-2 px-5 py-3"><span className="font-display text-3xl text-red text-glow-red"><CountUp value={c.points_balance} /></span><span className="font-mono text-[.6rem] tracking-[.2em] text-mute">PTS DISPONIBLES</span></div>
      </PageHeader>
      {rewards.length === 0 ? <Empty title="Pronto habrá recompensas disponibles" /> : GROUPS.map((g) => {
        const list = by(g.key);
        if (!list.length) return null;
        return (
          <section key={g.key} className="mb-10">
            <Reveal className="mb-4 flex items-end justify-between">
              <div><p className="eyebrow">{g.hint}</p><h2 className="font-display text-3xl uppercase">{g.title} <span className="text-white/25">{num(list.length)}</span></h2></div>
            </Reveal>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((r, i) => <Reveal key={r.id} delay={(i % 3) * 80} className="h-full"><RewardCard r={r} balance={c.points_balance} rank={info.current.rank} levels={levels} /></Reveal>)}
            </div>
          </section>
        );
      })}
    </>
  );
}
