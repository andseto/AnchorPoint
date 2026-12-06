import type { Metadata, Viewport } from "next";
import { Urbanist } from "next/font/google";
import { connection } from "next/server";
import { Scene } from "@/components/Scene";
import "./globals.css";

const sans = Urbanist({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = { title: "AnchorPoint", robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#4a5d82" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection(); // every page renders per request so the CSP nonce can be applied
  return (
    <html lang="en" className={sans.variable}>
      <body>
        <Scene />
        {children}
      </body>
    </html>
  );
}
