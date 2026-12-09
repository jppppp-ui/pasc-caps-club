"use client";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { PendingContext, SubmitButton, useNoResetSubmit, type FormAction } from "@/components/forms";

const newKey = () => crypto.randomUUID();

export function PurchaseForm({ action, customerId, moneyPerPoint, balance }: { action: FormAction; customerId: string; moneyPerPoint: number; balance: number }) {
  const [state, formAction, pending] = useActionState(action, {});
  const onSubmit = useNoResetSubmit(formAction);
  const [key, setKey] = useState(newKey);
  const [amount, setAmount] = useState("");
  const [noPoints, setNoPoints] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      // Compra registrada: se prepara una clave nueva para la siguiente compra y se limpia el formulario.
      setKey(newKey());
      setAmount("");
      setNoPoints(false);
      setConfirming(false);
      ref.current?.reset();
    } else if (state.error) setConfirming(false);
  }, [state]);

  const value = Number(amount.replace(/[$,\s]/g, ""));
  const points = !noPoints && value > 0 ? Math.floor(value / moneyPerPoint) : 0;
  const fmt = (n: number) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(n);

  return (
    <PendingContext.Provider value={pending}>
    <form ref={ref} onSubmit={onSubmit} className="panel space-y-4 p-6">
      <input type="hidden" name="customerId" value={customerId} />
      <input type="hidden" name="idem" value={key} />
      <label className="field"><span>Importe de la compra (MXN)</span>
        <input className="input !text-3xl font-display !py-4" name="amount" inputMode="decimal" placeholder="$0.00" required value={amount}
          onChange={(e) => { setAmount(e.target.value); setConfirming(false); }} autoFocus /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="field"><span>Número de ticket / folio (recomendado)</span><input className="input" name="ticketRef" maxLength={60} placeholder="Evita registrar dos veces" /></label>
        <label className="field"><span>Nota (opcional)</span><input className="input" name="notes" maxLength={300} /></label>
      </div>
      <label className="flex cursor-pointer items-center gap-3 text-sm">
        <input type="checkbox" name="noPoints" checked={noPoints} onChange={(e) => { setNoPoints(e.target.checked); setConfirming(false); }} className="h-4 w-4 accent-[#e3141d]" />
        Compra promocional sin puntos (se registra el gasto, pero no genera puntos)
      </label>

      <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-5 py-4">
        <div>
          <p className="eyebrow">Puntos a otorgar</p>
          <p className="text-xs text-mute">{fmt(moneyPerPoint)} = 1 punto · saldo actual {balance}</p>
        </div>
        <p className="font-display text-5xl text-red">+{points}</p>
      </div>

      {!confirming ? (
        <button type="button" className="btn btn-red w-full py-4 text-base" disabled={!(value > 0)} onClick={() => setConfirming(true)}>Continuar</button>
      ) : (
        <div className="rise space-y-3 rounded-xl border border-red/40 bg-red/5 p-4">
          <p className="text-sm">Confirma: compra de <b>{fmt(value)}</b> que otorga <b>{points} puntos</b>.</p>
          <div className="flex gap-2">
            <button type="button" className="btn btn-ghost flex-1" onClick={() => setConfirming(false)}>Corregir</button>
            <SubmitButton className="btn btn-red flex-1">Confirmar compra</SubmitButton>
          </div>
        </div>
      )}
      {state.error && <p className="text-sm text-red">{state.error}</p>}
      {state.ok && (
        <div key={state.at} className="rise rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
          <p className="font-semibold text-emerald-300">✓ {state.ok}</p>
          <div className="mt-3 flex gap-2">
            <Link href={`/admin/clientes/${customerId}`} className="btn btn-ghost btn-sm">Ver perfil</Link>
            <Link href="/admin/compra" className="btn btn-ghost btn-sm">Otro cliente</Link>
          </div>
        </div>
      )}
    </form>
    </PendingContext.Provider>
  );
}
