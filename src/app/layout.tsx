import type { Metadata, Viewport } from "next";
import { Anton, Manrope } from "next/font/google";
import "./globals.css";
import { RegisterSW } from "@/components/register-sw";

const display = Anton({ weight: "400", subsets: ["latin"], variable: "--font-display" });
const body = Manrope({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: { default: "PASC CAPS CLUB", template: "%s · PASC CAPS CLUB" },
  description: "Programa oficial de fidelización de PASC CAPS. Comprar tiene recompensas.",
  applicationName: "PASC CAPS CLUB",
  appleWebApp: { capable: true, title: "PASC CLUB", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: "#070708", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${display.variable} ${body.variable}`}>
      <body>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
