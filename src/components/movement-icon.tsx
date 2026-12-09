import { ICheck, IChart, IGift, ISpark, ISwap } from "./icons";
export function MovementIcon({ type, points }: { type: string; points: number }) {
  const icon = type === "purchase" ? <IChart size={16} /> : type === "redemption" || type === "redemption_refund" ? <IGift size={16} /> : type.startsWith("manual") ? <ISpark size={16} /> : type === "purchase_void" ? <ISwap size={16} /> : <ICheck size={16} />;
  return <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 ${points >= 0 ? "bg-emerald-400/10 text-emerald-400" : "bg-red/10 text-red"}`}>{icon}</span>;
}
