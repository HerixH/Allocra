import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Terms. Allocra",
  description: "The terms for using Allocra, a non custodial methodology tool for Base tokenized stocks.",
};

export default function TermsPage() {
  return (
    <LegalPage
      kicker="Terms"
      title="Terms and conditions"
      lede="Allocra is a tool for writing a methodology and reading a target book. Using the site means you accept the limits below."
    >
      <p>
        Allocra publishes methodologies and target weights for Coinbase tokenized stocks. It does not custody assets, pool funds, or route orders. Tokenized stocks are not offered to US persons. Reference values are Chainlink NAVs, not executable prices.
      </p>

      <h2>What the site is</h2>
      <p>
        Allocra publishes methodologies and target weights for Coinbase tokenized stocks on Base. You can construct a book, save it in this browser, and read the rules hash. The IndexRegistry contract is not deployed, so a saved index is a local record until a registration transaction exists.
      </p>

      <h2>What the site does not do</h2>
      <p>
        Allocra does not custody assets, pool funds, or route orders. It does not offer tokenized stocks to US persons. It is not a broker, an exchange, a fund, or an investment adviser. Nothing on the site is an offer to buy or sell a security or a token.
      </p>
      <p>
        A Chainlink NAV is a total-return reference value. Allocra does not settle trades against it. Feeds can go stale outside market hours, and a stale NAV can still appear in a ranking. A percentage on a reference bar compares that token’s published NAV with the tallest NAV in the same book. The allocation ring shows target weights. Neither figure is an executable price.
      </p>

      <h2>Your responsibility</h2>
      <p>
        You decide whether a target book fits your own situation. Theme tags are an Allocra curator map of each issuer’s business. Words such as strongest, weakest, growth, earnings, and dividend describe the rule you wrote. Earnings, revenue, and dividend yield are absent from the Tokenized Stocks API, and Allocra leaves them out.
      </p>
      <p>
        If you later connect a wallet and approve a transaction, that approval is yours. Network fees are yours. Allocra does not hold the tokens that transaction moves.
      </p>

      <h2>Third-party data</h2>
      <p>
        Token lists, supplies, multipliers, NAVs, and icons come from Coinbase and from Chainlink through Coinbase’s public API. An index page also reads Bankr’s public component list and Base Stonk’s public launch counts. Allocra can show a gap, a delay, or a change in that data. A missed reply means the check was not completed. It does not mean the book was rejected, and it does not create a pair. Availability of those services is outside this site’s control.
      </p>
      <p>
        Allocra does not issue a token. A Bankr basket and a Base Stonk launch are actions you take on those sites, from a wallet you control. Tokenized-stock trades on Bankr are not offered to US persons and require Bankr’s own location check.
      </p>

      <h2>The software</h2>
      <p>
        The site is provided as it runs. These pages describe this build on December 12, 2026. A later build can change the methodology text, and a changed methodology produces a new rules hash. These terms are a description of the product. They are not a substitute for advice from your own counsel.
      </p>
    </LegalPage>
  );
}
