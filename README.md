# Allocra

Allocra turns a written rule into a public target book of Coinbase tokenized stocks on Base. The rules hash is the identity of that rule. Chainlink NAVs are reference values, not returns and not execution prices. The wallet stays with the holder.

Allocra does not custody tokens, pool funds, route an order, or issue a token. The IndexRegistry contract can store a name, the rules hash, and the target weights. It cannot hold tokens. It is not deployed, so the registration call on an index page is a preview.

## What a book is

Names come from the public Coinbase Tokenized Stocks API. A ticker ends in `c`, such as `NVDAc`. The contract address is the identity of the token.

A prompt can name a theme and a count. Qualifying names are ordered by theme fit, then by reference capitalization. Two or more tickers written in the prompt become the book, in that order, and theme rank is not used. Weights are in basis points and sum to 10,000.

The rules hash is a SHA-256 fingerprint of the methodology. Its short form is shown with the reference values.

## Bankr and Base Stonk

An index page checks the open book against two public reads.

Bankr reports which names can sit in a basket. If the open book does not fit, the page leaves that book unchanged and shows the names that can. Copying the Bankr message copies text. Allocra does not submit it.

Base Stonk reports how many tokens other people have paired with those contracts. Allocra does not launch one.

## Run

```bash
npm install
npm run dev
```

The app is at `http://localhost:3000`. `npm test` runs the methodology checks.

Saved indexes stay in the browser under `allocra.indexes.v1`. Reference-level readings stay under `allocra.marks.v1`. This build does not run analytics cookies and does not ask for a wallet.
