import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { connection } from "next/server";
import "./globals.css";

const sans = Barlow({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-sans", display: "swap" });
const display = Barlow_Condensed({ subsets: ["latin"], weight: "700", variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  title: "Gym plan",
  robots: { index: false, follow: false },
  icons: { icon: "/assets/icon-512.png", apple: "/assets/icon-180.png" },
  appleWebApp: { title: "Gym plan" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#17191c" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection(); // every page renders per request so the CSP nonce can be applied
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
