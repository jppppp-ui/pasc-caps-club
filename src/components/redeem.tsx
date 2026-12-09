"use client";
import { useActionState, useEffect, useRef, useState, startTransition } from "react";
import { createPortal } from "react-dom";
import QRCode from "qrcode";
import { PendingContext, SubmitButton, type FormAction } from "./forms";
import { IUnlock } from "./icons";
import { haptic } from "./motion";

/** Canje en hoja inferior: confirmación, animación de desbloqueo y código con QR. */
export function RedeemButton({ action, rewardId, cost, name, balance, imageId }: { action: FormAction; rewardId: string; cost: number; name: string; balance: number; imageId: string | null }) {
  const [state, formAction, pending] = useActionState(action, {});
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [qr, setQr] = useState("");
  const code = state.data?.code as string | undefined;
  const fired = useRef<string | null>(null);
  useEffect(() => {
    if (code && fired.current !== code) {
      fired.current = code;
      haptic(40);
      QRCode.toDataURL(code, { margin: 1, width: 260 }).then(setQr);
    }
  }, [code]);
  const close = () => { setClosing(true); setTimeout(() => { setOpen(false); setClosing(false); }, 270); };
  const fmt = (n: number) => new Intl.NumberFormat("es-MX").format(n);

  return (
    <>
      <button type="button" onClick={() => { haptic(); setOpen(true); }} className="btn btn-red w-full">
        <IUnlock size={16} /> Canjear · {fmt(cost)} pts
      </button>
      {open && createPortal(
        <div className="fixed inset-0 z-[80] grid items-end sm:place-items-center">
          <div className="sheet-backdrop absolute inset-0 bg-black/75 backdrop-blur-md" data-closing={closing || undefined} onClick={() => !pending && close()} />
          <div className="sheet relative w-full overflow-hidden rounded-t-[2rem] border border-white/10 bg-[#0e0e11] p-6 pb-10 safe-bottom sm:max-w-md sm:rounded-[2rem] sm:pb-6" data-closing={closing || undefined} role="dialog" aria-modal="true">
            <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
            {!code ? (
              <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => formAction(fd)); }}>
                <PendingContext.Provider value={pending}>
                  <input type="hidden" name="rewardId" value={rewardId} />
                  <div className="flex items-center gap-4">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-graphite to-ink">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {imageId ? <img src={`/api/images/${imageId}`} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-3xl text-red">◆</span>}
                    </div>
                    <div className="min-w-0"><p className="eyebrow">Confirmar canje</p><p className="mt-1 font-display text-2xl uppercase leading-tight">{name}</p></div>
                  </div>
                  <div className="mt-6 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-2xl bg-white/[.04] p-3"><p className="eyebrow !text-[.55rem]">Tienes</p><p className="font-display text-2xl">{fmt(balance)}</p></div>
                    <div className="rounded-2xl bg-red/10 p-3"><p className="eyebrow !text-[.55rem] !text-red">Usas</p><p className="font-display text-2xl text-red">-{fmt(cost)}</p></div>
                    <div className="rounded-2xl bg-white/[.04] p-3"><p className="eyebrow !text-[.55rem]">Te quedan</p><p className="font-display text-2xl">{fmt(balance - cost)}</p></div>
                  </div>
                  <p className="mt-4 text-center text-xs text-mute">Recibirás un código único. Muéstralo en tienda para recibir tu recompensa.</p>
                  {state.error && <p className="pop mt-3 text-center text-sm text-red">{state.error}</p>}
                  <div className="mt-5 flex gap-2">
                    <button type="button" onClick={close} className="btn btn-ghost flex-1">Cancelar</button>
                    <SubmitButton className="btn btn-red flex-1" pendingText="Canjeando…">Confirmar</SubmitButton>
                  </div>
                </PendingContext.Provider>
              </form>
            ) : (
              <div className="text-center">
                <div className="relative mx-auto grid h-20 w-20 place-items-center">
                  <span className="absolute inset-0 rounded-full bg-red/30" style={{ animation: "pop .7s var(--ease-spring) both" }} />
                  <span className="pulse-red absolute inset-0 rounded-full border-2 border-red" />
                  <span className="pop relative text-white" style={{ animationDelay: ".2s" }}><IUnlock size={34} /></span>
                </div>
                <p className="eyebrow rise mt-4" style={{ ["--d" as string]: "250ms" }}>Recompensa desbloqueada</p>
                <p className="rise font-display text-3xl uppercase" style={{ ["--d" as string]: "350ms" }}>{name}</p>
                <div className="rise mx-auto mt-5 w-fit rounded-3xl bg-white p-3 shadow-[0_20px_50px_-10px_rgba(255,31,45,.6)]" style={{ ["--d" as string]: "500ms" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {qr ? <img src={qr} alt={code} className="h-44 w-44" /> : <div className="skeleton h-44 w-44" />}
                </div>
                <p className="rise mt-4 font-mono text-2xl font-bold tracking-[.2em]" style={{ ["--d" as string]: "650ms" }}>{code}</p>
                <p className="rise mt-2 text-xs text-mute" style={{ ["--d" as string]: "750ms" }}>También lo encuentras en Mis puntos → Mis canjes.</p>
                <button onClick={close} className="btn btn-white rise mt-6 w-full" style={{ ["--d" as string]: "850ms" }}>Listo</button>
              </div>
            )}
          </div>
        </div>
      , document.body)}
    </>
  );
}

