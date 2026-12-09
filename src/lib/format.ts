export const mxn = (n: number | string) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 2 }).format(Number(n));
export const num = (n: number | string) => new Intl.NumberFormat("es-MX").format(Number(n));
export const fecha = (d: Date | string) =>
  new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: "America/Mexico_City" }).format(new Date(d));
export const fechaHora = (d: Date | string) =>
  new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City" }).format(
    new Date(d),
  );
/** Fecha YYYY-MM-DD para inputs type=date */
export const isoDate = (d: Date | string | null) => {
  if (!d) return "";
  if (typeof d === "string") return d.slice(0, 10);
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const MOVEMENT_LABEL: Record<string, string> = {
  purchase: "Compra",
  purchase_void: "Compra anulada",
  manual_add: "Puntos agregados",
  manual_deduct: "Puntos descontados",
  correction: "Corrección",
  redemption: "Canje de recompensa",
  redemption_refund: "Canje cancelado (reembolso)",
};

export const CATEGORIES = ["gorras", "perfumes", "ropa", "tenis", "accesorios"] as const;
export const CATEGORY_LABEL: Record<string, string> = {
  gorras: "Gorras", perfumes: "Perfumes", ropa: "Ropa", tenis: "Tenis", accesorios: "Accesorios",
};

/** Normaliza teléfonos mexicanos a 10 dígitos (quita +52, espacios y guiones). */
export function normalizePhone(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("52")) d = d.slice(2);
  if (d.length === 13 && d.startsWith("521")) d = d.slice(3);
  return d;
}

/** Días que faltan para que termine una fecha (hora de México, UTC-6). */
export function daysLeft(endDate: string) {
  const end = new Date(`${endDate.slice(0, 10)}T23:59:59-06:00`).getTime();
  return Math.max(0, Math.ceil((end - Date.now()) / 86400000) - 1);
}
export const endsLabel = (endDate: string) => {
  const d = daysLeft(endDate);
  return d === 0 ? "Termina hoy" : d === 1 ? "Termina mañana" : `Termina en ${d} días`;
};

/** Beneficios propios de un nivel (sin las líneas "Todo lo de …"), para vistas cortas. */
export const ownPerks = (benefits: string[]) => {
  const own = benefits.filter((b) => !/^todo lo de\b/i.test(b.trim()));
  return own.length ? own : benefits;
};
