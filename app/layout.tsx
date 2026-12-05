import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import { connection } from "next/server";
import "./globals.css";

const sans = Manrope({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = { title: "AnchorPoint", robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#F5F7FB" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection(); // every page renders per request so the CSP nonce can be applied
  return (
    <html lang="en" className={sans.variable}>
      <body>
        <div className="orb orb-1" aria-hidden />
        <div className="orb orb-2" aria-hidden />
        <div className="orb orb-3" aria-hidden />
        {children}
      </body>
    </html>
  );
}
