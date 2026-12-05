"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home", d: "M3 11l9-8 9 8M5 10v10h14V10" },
  { href: "/accounts", label: "Accounts", d: "M3 6h18v13H3zM3 10h18" },
  { href: "/spending", label: "Spending", d: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" },
  { href: "/investments", label: "Invest", d: "M3 17l6-6 4 4 8-8M15 7h6v6" },
  { href: "/hobbies", label: "Hobbies", d: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" },
  { href: "/settings", label: "Settings", d: "M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4" },
];

export function NavBar() {
  const path = usePathname();
  return (
    <nav className="glass nav" aria-label="Main">
      <div className="brand">
        <img src="/assets/anchorpoint-mark.png" alt="" width={34} height={35} />
        AnchorPoint
      </div>
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="nav-link" aria-current={path === l.href ? "page" : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d={l.d} />
          </svg>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
