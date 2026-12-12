import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Privacy. Allocra",
  description: "What Allocra stores on your device, and what leaves the browser when you construct an index.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      kicker="Privacy"
      title="Privacy"
      lede="Allocra has no accounts. The indexes you save stay in this browser. A construct request sends your prompt to this site so it can read the public token list."
    >
      <h2>No account</h2>
      <p>
        There is no sign-in, no email address, and no profile. The creator name on a saved index is a label you type. It is stored with that index on this device.
      </p>

      <h2>Stored on this device</h2>
      <p>Two browser storage keys hold your local records:</p>
      <ul>
        <li><span className="mono">allocra.indexes.v1</span> stores saved indexes: the name, the prompt, the holdings, the rules, and the rules hash.</li>
        <li><span className="mono">allocra.marks.v1</span> stores the reference-level readings for an index on this browser.</li>
      </ul>
      <p>
        Remove on the dashboard, on Explore, or on the index page asks you to confirm inside the page, then deletes that saved index and its readings. Clearing this site’s data in the browser deletes all of them. Another browser, or another person, does not receive those copies.
      </p>

      <h2>What a page load reads</h2>
      <p>
        Dashboard, Explore, Universe, and an index page ask this site to read the public Coinbase Tokenized Stocks API. The server uses that list to build the books on the page. The request does not include your saved indexes, your creator label, or a wallet address. This build keeps the reply in server memory for about a minute, then reads the list again.
      </p>

      <h2>What a construct request sends</h2>
      <p>
        Construct sends the prompt to this site’s <span className="mono">/api/compose</span> route. The server reads the public Coinbase Tokenized Stocks API and returns the book. This build does not write the prompt or the book to a database.
      </p>
      <p>
        Company icons are loaded through <span className="mono">/api/icon</span>. That route fetches a public PNG from <span className="mono">metadata.coinbase.com</span> and returns it as an image. The request contains the icon address, and nothing else from your saved indexes. If the icon does not arrive, the page shows a letter instead.
      </p>

      <h2>What a venue check sends</h2>
      <p>
        An index page sends each holding’s symbol, contract address, and weight to this site’s <span className="mono">/api/partners</span> route. The server uses those addresses to read Bankr’s public list of eligible index components and Base Stonk’s public count of paired launches. The request does not include a wallet address, a private key, or your saved creator label. This build does not write that check to a database.
      </p>

      <h2>What this build does not collect</h2>
      <p>
        This build does not run advertising or analytics cookies. It does not ask for a wallet, and it does not read token balances. Chainlink NAVs and token supplies are read from Coinbase’s public API. Those figures can be missing or stale outside market hours.
      </p>
    </LegalPage>
  );
}
