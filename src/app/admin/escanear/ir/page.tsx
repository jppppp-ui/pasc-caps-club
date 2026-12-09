import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { one } from "@/lib/db";

export default async function Ir({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  await requireAdmin();
  const raw = ((await searchParams).c ?? "").trim().toUpperCase().replace(/^PASCCLUB:/, "").replace(/\s/g, "");
  if (raw.startsWith("RC-")) {
    const r = await one<{ code: string }>("SELECT code FROM redemptions WHERE code = $1", [raw]);
    if (r) redirect(`/admin/canjes?codigo=${encodeURIComponent(r.code)}`);
  } else if (raw) {
    const c = await one<{ id: string }>("SELECT id FROM customers WHERE code = $1", [raw]);
    if (c) redirect(`/admin/compra?cliente=${c.id}`);
  }
  redirect("/admin/escanear?e=1");
}
