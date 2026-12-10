import Link from "next/link";
import { BrandMark, BrandName } from "@/components/brand-mark";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-grid">
          <div>
            <Link href="/" className="brand footer-brand">
              <BrandMark />
              <span>
                <BrandName />
                <span>BUILD. PROGRAM. INVEST.</span>
              </span>
            </Link>
            <p className="footer-note">
              Programmable stock indexes on Base. A methodology, a target book, and a rules hash. The wallet stays with the holder.
            </p>
            <div className="footer-facts">
              <span>Non-custodial</span>
              <span>Base</span>
              <span>Chain 8453</span>
            </div>
          </div>
          <div>
            <p className="footer-label">Product</p>
            <nav className="footer-links" aria-label="Product">
              <Link href="/">Dashboard</Link>
              <Link href="/create">Create</Link>
              <Link href="/explore">Explore</Link>
              <Link href="/universe">Universe</Link>
            </nav>
          </div>
          <div>
            <p className="footer-label">Network</p>
            <nav className="footer-links" aria-label="Network">
              <a href="https://www.base.org" target="_blank" rel="noreferrer">Base</a>
              <a href="https://docs.base.org/sdks/tokenized-stocks/overview" target="_blank" rel="noreferrer">Tokenized Stocks API</a>
              <a href="https://basescan.org" target="_blank" rel="noreferrer">BaseScan</a>
            </nav>
          </div>
          <div>
            <p className="footer-label">Notice</p>
            <nav className="footer-links" aria-label="Notice">
              <Link href="/how-it-works">How it works</Link>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
            </nav>
          </div>
        </div>
      </div>
      <div className="app-legal">
        <Link href="/how-it-works">How it works</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
      </div>
    </footer>
  );
}
