import { requireCustomer } from "@/lib/auth";
import { getMe, visibleRewards } from "@/lib/customer-view";
import { num } from "@/lib/format";
import { Empty } from "@/components/ui";
import { RewardCard } from "@/components/reward-card";

export const metadata = { title: "Recompensas" };

export default async function Recompensas() {
  const me = await requireCustomer();
  const { c, info, levels } = await getMe(me.customer_id);
  const rewards = await visibleRewards();
  return (
    <>
      <div className="rise mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><p className="eyebrow">Canjea tus puntos</p><h1 className="font-display text-4xl uppercase">Recompensas</h1></div>
        <p className="panel px-4 py-2 text-sm">Tienes <b className="font-display text-xl text-red">{num(c.points_balance)}</b> puntos</p>
      </div>
      {rewards.length === 0 ? <Empty title="Pronto habrá recompensas disponibles" /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rewards.map((r) => <RewardCard key={r.id} r={r} balance={c.points_balance} rank={info.current.rank} levels={levels} />)}
        </div>
      )}
    </>
  );
}
