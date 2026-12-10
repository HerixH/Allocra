"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark, BrandName } from "@/components/brand-mark";
import { NetworkFacts } from "@/components/network-facts";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/create", label: "Create" },
  { href: "/explore", label: "Explore" },
  { href: "/universe", label: "Universe" },
];

function sectionActive(href: string, pathname: string) {
  if (href === "/") return pathname === "/";
  if (href === "/explore") return pathname.startsWith("/explore") || pathname.startsWith("/indexes");
  return pathname === href || pathname.startsWith(`${href}/`);
}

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
            const active = sectionActive(link.href, pathname);
            return (
              <Link key={link.href} href={link.href} className={active ? "active" : ""} aria-current={active ? "page" : undefined}>
                {link.label}
              </Link>
            );
          })}
        </nav>
        <NetworkFacts className="header-facts" />
      </div>
    </header>
    <nav className="tabbar" aria-label="Sections">
      {LINKS.map((link) => {
        const active = sectionActive(link.href, pathname);
        return (
          <Link key={link.href} href={link.href} className={active ? "active" : ""} aria-current={active ? "page" : undefined}>
            {link.label}
          </Link>
        );
      })}
    </nav>
    </>
  );
}
