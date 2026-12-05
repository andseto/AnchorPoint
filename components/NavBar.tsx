"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Overview", d: "M4 13h7V4H4zM13 20h7V4h-7zM4 20h7v-5H4z" },
  { href: "/journal", label: "Journal", d: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM9 9h6M9 13h6" },
  { href: "/money", label: "Money", d: "M3 6h18v13H3zM3 10h18M7 15h4" },
  { href: "/setup", label: "Setup", d: "M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4" },
];

export function NavBar() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Main">
      <div className="brand"><img src="/assets/anchorpoint-mark.png" alt="" width={32} height={33} />AnchorPoint</div>
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="nav-link" aria-current={path === l.href ? "page" : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden><path d={l.d} /></svg>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
