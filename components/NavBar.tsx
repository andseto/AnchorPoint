"use client";

import Link from "next/link";
import { Privacy } from "./Privacy";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Overview", d: "M4 13h7V4H4zM13 20h7V4h-7zM4 20h7v-5H4z" },
  { href: "/spending", label: "Spending", d: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5" },
  { href: "/budgets", label: "Budgets", d: "M12 3v9l7 5M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" },
  { href: "/investments", label: "Invest", d: "M3 17l6-6 4 4 8-8M15 7h6v6" },
  { href: "/accounts", label: "Accounts", d: "M3 6h18v13H3zM3 10h18M7 15h4" },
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
      <Privacy />
    </nav>
  );
}
