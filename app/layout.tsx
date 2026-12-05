import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import { connection } from "next/server";
import "./globals.css";

const sans = Manrope({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = { title: "AnchorPoint", robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0b1020" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection(); // every page renders per request so the CSP nonce can be applied
  return (
    <html lang="en" className={sans.variable}>
      <body>{children}</body>
    </html>
  );
}
