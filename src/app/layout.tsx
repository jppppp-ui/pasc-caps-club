import type { Metadata, Viewport } from "next";
import { Anton, Manrope, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { RegisterSW } from "@/components/register-sw";
import { AmbientFx } from "@/components/motion";

const display = Anton({ weight: "400", subsets: ["latin"], variable: "--font-display" });
const body = Manrope({ subsets: ["latin"], variable: "--font-body" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", weight: ["400", "500", "700"] });

export const metadata: Metadata = {
  title: { default: "PASC CAPS CLUB", template: "%s · PASC CAPS CLUB" },
  description: "El club privado de PASC CAPS. No es solamente comprar. Es pertenecer.",
  applicationName: "PASC CAPS CLUB",
  appleWebApp: { capable: true, title: "PASC CLUB", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: "#050506", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>
        <div className="atmosphere" aria-hidden><div className="grid-lines" /></div>
        <div className="grain" aria-hidden />
        {children}
        <AmbientFx />
        <RegisterSW />
      </body>
    </html>
  );
}
