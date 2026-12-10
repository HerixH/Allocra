"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark, BrandName } from "@/components/brand-mark";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/create", label: "Create" },
  { href: "/explore", label: "Explore" },
  { href: "/universe", label: "Universe" },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <>
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="brand">
          <BrandMark />
          <span>
            <BrandName />
            <span>BUILD. PROGRAM. INVEST.</span>
          </span>
        </Link>
        <nav className="nav">
          {LINKS.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link key={link.href} href={link.href} className={active ? "active" : ""}>
                {link.label}
              </Link>
            );
          })}
        </nav>
        <p className="header-facts">
          <span>Non-custodial</span>
          <span>Base</span>
          <span>Chain 8453</span>
        </p>
      </div>
    </header>
    <nav className="tabbar" aria-label="Sections">
      {LINKS.map((link) => {
        const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
        return (
          <Link key={link.href} href={link.href} className={active ? "active" : ""}>
            {link.label}
          </Link>
        );
      })}
    </nav>
    </>
  );
}
