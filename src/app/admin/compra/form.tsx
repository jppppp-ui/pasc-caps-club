"use client";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { PendingContext, SubmitButton, useNoResetSubmit, type FormAction } from "@/components/forms";
import { CountUp, haptic } from "@/components/motion";

const newKey = () => crypto.randomUUID();
const CHIPS = [100, 200, 500, 1000];
const fmt = (n: number) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);

/** Registro rápido de compra: importe grande, atajos, cálculo en vivo, confirmación y animación de éxito. */
export function PurchaseForm({ action, customerId, block, perBlock, balance, name }: { action: FormAction; customerId: string; block: number; perBlock: number; balance: number; name: string }) {
  const [state, formAction, pending] = useActionState(action, {});
  const onSubmit = useNoResetSubmit(formAction);
  const [key, setKey] = useState(newKey);
  const [amount, setAmount] = useState("");
  const [noPoints, setNoPoints] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [success, setSuccess] = useState<null | { points: number; balance: number | null; levelUp: string | null; amount: number; dup: boolean }>(null);
  const ref = useRef<HTMLFormElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.ok && state.data) {
      haptic(40);
      setSuccess({ points: Number(state.data.points ?? 0), balance: (state.data.balance as number | null) ?? null, levelUp: (state.data.levelUp as string | null) ?? null, amount: Number(state.data.amount ?? 0), dup: String(state.ok).includes("ya se había") });
      setKey(newKey()); setAmount(""); setNoPoints(false); setConfirming(false);
      ref.current?.reset();
    } else if (state.error) { setConfirming(false); haptic(20); }
  }, [state]);

  const value = Number(amount.replace(/[$,\s]/g, "")) || 0;
  const points = !noPoints && value > 0 ? Math.floor((value * perBlock) / block + 1e-9) : 0;
  const add = (n: number) => { haptic(); setConfirming(false); setAmount(String(Math.round((value + n) * 100) / 100)); };

  if (success)
    return (
      <div className="panel edge relative overflow-hidden p-8 text-center">
        <div className="pointer-events-none absolute inset-x-0 -top-32 mx-auto h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />
        <svg viewBox="0 0 60 60" className="pop relative mx-auto h-24 w-24">
          <circle className="check-ring" cx="30" cy="30" r="25" fill="none" stroke="#34d399" strokeWidth="3" />
          <path className="check-draw" d="m19 31 7 7 15-16" fill="none" stroke="#34d399" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <p className="eyebrow rise mt-5" style={{ ["--d" as string]: "300ms" }}>{success.dup ? "Ya estaba registrada" : "Compra registrada"} · {fmt(success.amount)}</p>
        <p className="rise mt-2 font-display text-7xl text-emerald-400" style={{ ["--d" as string]: "400ms" }}>+<CountUp value={success.points} duration={1100} /></p>
        <p className="rise font-mono text-xs tracking-[.25em] text-mute" style={{ ["--d" as string]: "450ms" }}>PUNTOS PARA {name.toUpperCase()}</p>
        {success.balance !== null && <p className="rise mt-4 text-sm" style={{ ["--d" as string]: "550ms" }}>Nuevo saldo: <b className="font-display text-xl">{new Intl.NumberFormat("es-MX").format(success.balance)}</b> pts</p>}
        {success.levelUp && <div className="pop mx-auto mt-4 w-fit rounded-full border border-red/50 bg-red/15 px-4 py-2 font-display tracking-widest text-red" style={{ animationDelay: ".9s" }}>▲ SUBIÓ A {success.levelUp}</div>}
        <div className="rise mt-7 grid gap-2 sm:grid-cols-3" style={{ ["--d" as string]: "700ms" }}>
          <button onClick={() => { setSuccess(null); setTimeout(() => amountRef.current?.focus(), 50); }} className="btn btn-red">Otra compra</button>
          <Link href={`/admin/clientes/${customerId}`} className="btn btn-ghost">Ver perfil</Link>
          <Link href="/admin/compra" className="btn btn-ghost">Otro cliente</Link>
        </div>
      </div>
    );

  return (
    <PendingContext.Provider value={pending}>
      <form ref={ref} onSubmit={onSubmit} className="panel space-y-5 p-5 sm:p-7">
        <input type="hidden" name="customerId" value={customerId} />
        <input type="hidden" name="idem" value={key} />
        <label className="block">
          <span className="eyebrow">Importe de la compra</span>
          <div className="mt-2 flex items-baseline gap-2 border-b-2 border-white/10 pb-2 transition focus-within:border-red">
            <span className="font-display text-4xl text-white/30">$</span>
            <input ref={amountRef} name="amount" inputMode="decimal" placeholder="0" required value={amount} autoFocus autoComplete="off"
              onChange={(e) => { setAmount(e.target.value.replace(/[^\d.,]/g, "")); setConfirming(false); }}
              className="w-full bg-transparent font-display text-[clamp(3rem,12vw,5rem)] leading-none outline-none placeholder:text-white/15" />
            <span className="font-mono text-xs text-mute">MXN</span>
          </div>
        </label>
        <div className="flex flex-wrap gap-2">
          {CHIPS.map((c) => <button key={c} type="button" onClick={() => add(c)} className="btn btn-ghost btn-sm press">+{fmt(c)}</button>)}
          {value > 0 && <button type="button" onClick={() => { setAmount(""); setConfirming(false); }} className="btn btn-sm press text-white/50 hover:text-white">Limpiar</button>}
        </div>

        <div className={`relative flex items-center justify-between overflow-hidden rounded-2xl border px-5 py-4 transition-colors duration-500 ${points > 0 ? "border-red/40 bg-red/[.07]" : "border-white/10 bg-black/30"}`}>
          <div>
            <p className="eyebrow">Puntos a otorgar</p>
            <p className="mt-1 font-mono text-[.65rem] text-mute">{perBlock} pts por cada {fmt(block)} · saldo actual {new Intl.NumberFormat("es-MX").format(balance)}</p>
          </div>
          <p key={points} className="pop font-display text-6xl text-red text-glow-red">+{points}</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="field"><span>Ticket / folio (evita duplicados)</span><input className="input" name="ticketRef" maxLength={60} placeholder="Ej. A-1024" /></label>
          <label className="field"><span>Nota (opcional)</span><input className="input" name="notes" maxLength={300} /></label>
        </div>
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[.02] px-4 py-3 text-sm">
          <span><b>Compra promocional sin puntos</b><br /><span className="text-xs text-mute">Se registra el gasto, pero no genera puntos</span></span>
          <input type="checkbox" name="noPoints" className="switch" checked={noPoints} onChange={(e) => { setNoPoints(e.target.checked); setConfirming(false); haptic(); }} />
        </label>

        {!confirming ? (
          <button type="button" className="btn btn-red w-full py-5 text-base" disabled={!(value > 0)} onClick={() => { haptic(); setConfirming(true); }}>Continuar</button>
        ) : (
          <div className="pop space-y-3 rounded-2xl border border-red/40 bg-red/[.06] p-4">
            <p className="text-center text-sm">¿Registrar <b>{fmt(value)}</b> para <b>{name}</b> con <b className="text-red">{points} puntos</b>?</p>
            <div className="flex gap-2">
              <button type="button" className="btn btn-ghost flex-1" onClick={() => setConfirming(false)}>Corregir</button>
              <SubmitButton className="btn btn-red flex-1" pendingText="Registrando…">Confirmar compra</SubmitButton>
            </div>
          </div>
        )}
        {state.error && <p key={state.at} className="pop rounded-xl border border-red/40 bg-red/10 px-4 py-3 text-sm text-red-100">{state.error}</p>}
      </form>
    </PendingContext.Provider>
  );
}
