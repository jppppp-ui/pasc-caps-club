import { getLogoId } from "@/lib/brand";

/**
 * Logotipo PASC CAPS: emblema circular oficial + "CLUB".
 * Si el propietario sube otra versión desde Configuración, se usa esa en toda la app.
 */
export async function Logo({ size = "md", club = true }: { size?: "sm" | "md" | "lg" | "xl"; club?: boolean }) {
  const logoId = await getLogoId();
  const src = logoId ? `/api/images/${logoId}` : "/brand/logo-256.png";
  const h = { sm: "h-8 w-8", md: "h-11 w-11", lg: "h-16 w-16", xl: "h-24 w-24" }[size];
  const text = { sm: "text-base", md: "text-xl", lg: "text-3xl", xl: "text-5xl" }[size];
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="PASC CAPS" className={`${h} object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,.6)]`} />
      {club && (
        <span className={`font-display ${text} leading-none tracking-[.12em]`}>
          <span className="text-bone">PASC CAPS</span> <span className="text-red">CLUB</span>
        </span>
      )}
    </span>
  );
}
