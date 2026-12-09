"use client";
import { createContext, startTransition, useActionState, useContext, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

export type ActionState = { ok?: string; error?: string; at?: number; data?: Record<string, unknown> };
export type FormAction = (prev: ActionState, fd: FormData) => Promise<ActionState>;

/** Estado "enviando" compartido: los formularios no se vacían si la acción devuelve un error. */
export const PendingContext = createContext(false);

/** Envía el formulario sin el reinicio automático de React (conserva lo escrito si hay errores). */
export function useNoResetSubmit(formAction: (fd: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  };
}

export function SubmitButton({ children, className = "btn btn-red", pendingText = "Procesando…" }: { children: React.ReactNode; className?: string; pendingText?: string }) {
  const status = useFormStatus();
  const ctxPending = useContext(PendingContext);
  const pending = status.pending || ctxPending;
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? (
        <>
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          {pendingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/** Formulario con mensajes de éxito/error devueltos por la acción del servidor. */
export function ActionForm({
  action, children, className, resetOnSuccess = false, render,
}: {
  action: FormAction;
  children?: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  render?: (s: ActionState) => React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  const onSubmit = useNoResetSubmit(formAction);
  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <PendingContext.Provider value={pending}>
      <form ref={ref} onSubmit={onSubmit} className={className}>
        {children}
        {render ? render(state) : <FormMessage state={state} />}
      </form>
    </PendingContext.Provider>
  );
}

export function FormMessage({ state }: { state: ActionState }) {
  if (!state.ok && !state.error) return null;
  return (
    <p key={state.at} role="status" className={`rise mt-3 text-sm ${state.error ? "text-red" : "text-emerald-400"}`}>
      {state.error ?? state.ok}
      {state.data?.tempPassword ? (
        <span className="mt-2 block rounded-lg border border-white/10 bg-black/40 px-3 py-2 font-mono text-base text-white">
          Contraseña temporal: {String(state.data.tempPassword)}
        </span>
      ) : null}
    </p>
  );
}

/** Botón de dos pasos para acciones delicadas: el primer clic pide confirmación en el propio botón. */
export function ConfirmSubmit({ children, confirmText = "¿Confirmar?", className = "btn btn-ghost btn-sm" }: { children: React.ReactNode; confirmText?: string; className?: string }) {
  const [armed, setArmed] = useState(false);
  const status = useFormStatus();
  const ctxPending = useContext(PendingContext);
  const pending = status.pending || ctxPending;
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  if (!armed)
    return (
      <button type="button" className={className} onClick={() => setArmed(true)}>
        {children}
      </button>
    );
  return (
    <button type="submit" disabled={pending} className={`${className} !border-red !text-red`}>
      {pending ? "…" : confirmText}
    </button>
  );
}
