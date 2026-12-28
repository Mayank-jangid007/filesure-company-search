# FileSure Company Search

A company-search page for Indian companies and LLPs, built for the FileSure
AI Builder Internship project. It is designed as if it were going live on
filesure.in for CAs, lawyers and business owners.

## What it does
- Search by **current name, former name, or company number**
- **Typo-tolerant**: one or two wrong letters, swapped letters, and missing
  legal suffixes ("Private Limited", "LLP") still find the right company
- **Near-twins stay distinguishable**: state, status, incorporation
  date, paid-up capital, former names and company number on every card
- **Filter by state and status**
- Helpful **no-match state** with "did you mean" suggestions
- Empty, wrong and very long input handled gracefully
- Responsive on phone and laptop, keyboard-friendly, screen-reader labels

## How search works (src/search.js)
Hand-written scoring instead of a fuzzy library, because company names have
special rules: legal words should not dominate ranking, "&" must equal "and",
and every score should be explainable. Each typed word is matched against
name words (exact > prefix > substring > edit-distance typo > swapped
letters), phrase matches get a bonus, extra name words get a small penalty,
and former-name matches rank just below current-name matches. Results carry
a "Matched on …" label so users see why a company appeared.

## Run locally
```bash
npm install
npm run dev
npm test        # 11 search tests on the real dataset
npm run build
```

## Data
`src/companies.json` holds the 600 companies from the brief CSV
(`companies.csv`, kept in the repo). To reload it:
```bash
npm run import:csv -- path/to/companies.csv
```
The importer maps columns by meaning (name, former name, number, state,
status, incorporation date, paid-up capital) and prints its mapping
for verification before deploying.

## Tech
React + Vite, plain CSS, no search library. Deployed on Vercel.
