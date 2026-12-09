import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { Scanner } from "./scanner";

export const metadata = { title: "Escanear QR" };

export default async function Escanear({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  await requireAdmin();
  const { e } = await searchParams;
  return (
    <>
      <PageHeader eyebrow="Acceso rápido" title="Escanear tarjeta" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Scanner />
        <div className="space-y-4">
          <form action="/admin/escanear/ir" className="panel space-y-3 p-5">
            <p className="font-semibold">Escribir código</p>
            <p className="text-sm text-mute">Código de cliente (PCC-XXXXXX) o código de canje (RC-XXXX-XXXX).</p>
            <input name="c" className="input font-mono uppercase" placeholder="PCC-…  o  RC-…" required />
            <button className="btn btn-white w-full">Buscar</button>
            {e && <p className="text-sm text-red">No se encontró ningún cliente o canje con ese código.</p>}
          </form>
          <div className="panel p-5 text-sm text-mute">
            <p className="mb-2 font-semibold text-white">¿Cómo funciona?</p>
            <p>El cliente abre <b>Mi tarjeta</b> en su celular. Al escanear su QR se abre su perfil para registrar la compra. Si escaneas el código de un canje, se abre la validación de la recompensa.</p>
          </div>
        </div>
      </div>
    </>
  );
}
