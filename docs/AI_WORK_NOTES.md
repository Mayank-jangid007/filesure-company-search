# AI work notes (English prompts used for this project)

1. "Build a company search page over 600 companies. Users rarely type the
   exact registered name, so search must handle current name, former name,
   company number and spelling mistakes. Show enough detail to tell
   near-twin companies apart. Filter by state and status. Handle no-match,
   empty and very long input. Design it like a live filesure.in product
   page for CAs and lawyers, responsive on phone and laptop."
2. "Do not use a fuzzy-search library. Write the scoring by hand so every
   ranking decision can be explained: legal suffixes must not dominate,
   & must equal and, former-name matches rank below current-name matches,
   and each result must say why it matched."
3. "Write tests first for: exact name, former name, misspelling, swapped
   letters, company number, near-twins, state filter, empty input,
   5000-character input, and no-match. Run them and show real output."
4. Steering corrections made during the build:
   - Rejected a generic admin-table layout; asked for product-style cards.
   - Rejected hiding former names; they must be visible on the card.
   - Asked for a no-match state with suggestions instead of a blank page.
   - Asked for an importer script so the brief CSV can replace the initial dataset
     in one command, with the column mapping printed for verification.
