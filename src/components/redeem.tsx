"use client";
import { useActionState, useEffect, useState } from "react";
import QRCode from "qrcode";
import { SubmitButton, type FormAction } from "./forms";

export function RedeemButton({ action, rewardId, cost, name }: { action: FormAction; rewardId: string; cost: number; name: string }) {
  const [state, formAction] = useActionState(action, {});
  const [armed, setArmed] = useState(false);
  const [qr, setQr] = useState("");
  const code = state.data?.code as string | undefined;
  useEffect(() => {
    if (code) QRCode.toDataURL(code, { margin: 1, width: 220 }).then(setQr);
  }, [code]);

  if (code)
    return (
      <div className="rise mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center">
        <p className="text-sm font-semibold text-emerald-300">¡Canje generado! Muestra este código en tienda</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr && <img src={qr} alt={code} className="mx-auto mt-3 h-36 w-36 rounded-lg" />}
        <p className="mt-2 font-mono text-xl tracking-widest">{code}</p>
        <p className="mt-1 text-xs text-mute">También lo encuentras en Mis puntos → Mis canjes.</p>
      </div>
    );
  return (
    <form action={formAction} className="mt-4">
      <input type="hidden" name="rewardId" value={rewardId} />
      {!armed ? (
        <button type="button" onClick={() => setArmed(true)} className="btn btn-red w-full">Canjear por {cost} pts</button>
      ) : (
        <div className="rise space-y-2">
          <p className="text-center text-xs text-white/70">Se descontarán {cost} puntos por “{name}”.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setArmed(false)} className="btn btn-ghost flex-1">Cancelar</button>
            <SubmitButton className="btn btn-red flex-1">Confirmar</SubmitButton>
          </div>
        </div>
      )}
      {state.error && <p className="mt-2 text-center text-sm text-red">{state.error}</p>}
    </form>
  );
}
