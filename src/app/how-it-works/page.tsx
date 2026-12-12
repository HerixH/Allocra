import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "How Allocra works",
  description: "How Allocra turns a written rule into a public target book of Coinbase tokenized stocks on Base.",
};

export default function HowItWorksPage() {
  return (
    <LegalPage
      kicker="Platform"
      title="How Allocra works"
      lede="You write a rule. Allocra reads the live Base tokenized-stock list, publishes a target book, and keeps the wallet with the holder."
    >
      <h2>The universe</h2>
      <p>
        Names come from the public Coinbase Tokenized Stocks API. Allocra keeps tokens with a positive supply on Base. A ticker ends in <span className="mono">c</span>, such as NVDAc. The contract address is the identity of the token.
      </p>

      <h2>A prompt becomes a book</h2>
      <p>
        The constructor reads the theme, the number of names, and the weight rule in your sentence. Themes come from an Allocra curator map of each issuer’s business. A prompt with no matching theme returns no book.
      </p>
      <p>
        Qualifying names are ordered by theme fit, then by reference capitalization. A primary theme match ranks ahead of a secondary match. A name with a published NAV ranks ahead of a name without one. Reference capitalization is the Chainlink total-return NAV multiplied by the raw token supply. The NAV already includes the multiplier, so Allocra does not multiply by it again.
      </p>
      <p>
        “Weakest”, “smallest”, and “lowest” select the smallest reference capitalizations in the theme. The rank uses that size figure. Earnings, losses, and price declines are absent from the feed.
      </p>
      <p>
        Two or more tickers written in the prompt become the book, in that order. Theme rank is not used for that book. A prompt that only asks for a smaller count still uses the rank, so a name inside that count stays in the book.
      </p>

      <h2>Weights and the rules hash</h2>
      <p>
        Equal weight gives every selected name the same target. The targets are stored in basis points and sum to 10,000. A single-name cap can raise the number of holdings so the cap still fits. A reference-capitalization weight is used when the prompt asks for it and at least two holdings have a NAV.
      </p>
      <p>
        The rules hash is a SHA-256 fingerprint of the methodology: the prompt, the themes, the count, the ranking text, the weight rule, and the disclosed limits. The hash is the public identity of the rule. Its short form is shown with the reference values. Earnings and yields stay out of that feed.
      </p>

      <h2>What the charts show</h2>
      <p>
        The reference chart reads the published Chainlink NAV for each name in the book. The scale on the side is that NAV in dollars. The figure on a bar is the same dollar amount, and the percentage under it compares that NAV with the tallest name in the book. A missing NAV stays flat and shows a dash. Those percentages are not target weights, and they are not returns.
      </p>
      <p>
        The allocation ring is the target book. Equal weight gives every selected name the same share, so five names are 20% each. Those slices sum to 100%.
      </p>
      <p>
        The reference level on the dashboard reads 100 when every holding in the selected book has a published NAV. It is a starting mark, not a backfilled price path. On an index page, the level starts at 100 the first time this browser sees a NAV for every holding, and it moves only after a later reading on this device. Those readings stay in <span className="mono">allocra.marks.v1</span>.
      </p>

      <h2>Bankr and Base Stonk</h2>
      <p>
        An index page checks the open book against two public reads. Bankr reports which names can sit in a basket. If one name cannot, the open book stays as written and the page shows the basket that can. Base Stonk reports how many tokens other people have paired with those contracts.
      </p>
      <p>
        Copying the Bankr message copies text for you to paste. Allocra does not submit that message, does not send an order, and does not launch a token. A Bankr index and a Base Stonk launch, if you make one, are transactions from a wallet you control.
      </p>

      <h2>What stays with you</h2>
      <p>
        Saving an index writes it to this browser. Removing it deletes that local copy. Allocra does not custody the tokens, pool funds, or route an order. Matching a target, when you choose to, is a transaction from a wallet you control.
      </p>

      <h2>The registry</h2>
      <p>
        The IndexRegistry contract is written to store a name, the rules hash, and the target weights. It is built so it cannot hold tokens. It is not deployed. Until a deployment is live, the registration call on an index page is a preview, and the dashboard says so.
      </p>
    </LegalPage>
  );
}
