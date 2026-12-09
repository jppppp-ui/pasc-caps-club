import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { createCustomerAction } from "@/app/actions/admin";
import { NewCustomerForm } from "./form";

export const metadata = { title: "Nuevo cliente" };

export default async function NuevoCliente() {
  await requireAdmin();
  return (
    <>
      <PageHeader eyebrow="Clientes" title="Registrar cliente" />
      <p className="mb-5 max-w-xl text-sm text-mute">Se genera un código único y una contraseña temporal. El cliente entra con su teléfono y crea su propia contraseña en el primer acceso.</p>
      <NewCustomerForm action={createCustomerAction} />
    </>
  );
}
