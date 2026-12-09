import { ViewTransition } from "react";

/** Transición suave entre páginas (View Transitions del navegador; sin soporte, la página cambia normal). */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
