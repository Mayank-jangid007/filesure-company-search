// Search engine for company names.
//
// Why hand-written instead of a fuzzy-search library?
// 1. Company names have special rules: legal suffixes (Private Limited,
//    LLP, Ltd) should not dominate ranking, and "&" vs "and" must match.
// 2. Every score below can be explained in one line in an interview.
// 3. 600 records is tiny, so we can afford careful scoring on each keystroke.

const LEGAL_WORDS = new Set([
  'private', 'limited', 'pvt', 'ltd', 'llp', 'company', 'co', 'india',
  'indian', 'the', 'and', '&',
])

// Make text comparable: lowercase, strip accents/punctuation, unify & / and.
export function normalise(text = '') {
  return String(text)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

// Company numbers (CIN/LLPIN style) compare without spaces or punctuation.
export function normaliseId(text = '') {
  return String(text).toUpperCase().replace(/[^A-Z0-9]/g, '')
}

function meaningfulTokens(text) {
  return normalise(text).split(' ').filter((w) => w && !LEGAL_WORDS.has(w))
}

// Classic edit distance, capped early so long inputs stay fast.
export function editDistance(a, b, cap = 3) {
  if (Math.abs(a.length - b.length) > cap) return cap + 1
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    let best = i
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      best = Math.min(best, row[j])
    }
    if (best > cap) return cap + 1
    prev = row
  }
  return prev[b.length]
}

// How well one typed word matches one name word. 0 = no match.
function wordScore(typed, word) {
  if (!typed || !word) return 0
  if (typed === word) return 100
  if (word.startsWith(typed)) return 88 - Math.min(10, word.length - typed.length)
  if (typed.startsWith(word) && word.length >= 4) return 72
  if (word.includes(typed) && typed.length >= 3) return 62
  // One typo is common, two is plausible on long words.
  const allowed = typed.length >= 7 ? 2 : 1
  const d = editDistance(typed, word, allowed)
  if (d <= allowed) return 70 - d * 12
  // Swapped neighbours ("acitve") are a very common typing slip.
  for (let i = 0; i < typed.length - 1; i++) {
    const swapped = typed.slice(0, i) + typed[i + 1] + typed[i] + typed.slice(i + 2)
    if (swapped === word) return 66
  }
  return 0
}

// Score a whole name against the query. Every typed word should find a home;
// one unmatched word drags the score down hard so near-twins separate.
function nameScore(query, name) {
  const q = meaningfulTokens(query)
  const words = meaningfulTokens(name)
  if (!q.length || !words.length) return 0
  let total = 0
  for (const typed of q) {
    total += Math.max(...words.map((w) => wordScore(typed, w)), 0)
  }
  let score = total / q.length
  // Bonus when the full phrase appears in order, e.g. "blue peak".
  if (normalise(name).includes(normalise(query))) score += 12
  // Small penalty for extra name words so the tighter match wins ties.
  score -= Math.max(0, words.length - q.length) * 1.5
  return score
}

// Search all companies. Returns ranked results with a human reason label,
// which the UI shows so users understand *why* a result appeared.
export function searchCompanies(companies, query, filters = {}) {
  const raw = String(query ?? '').slice(0, 200) // very long input: cap, never crash
  const q = raw.trim()
  const pool = companies.filter((c) =>
    (!filters.state || c.state === filters.state) &&
    (!filters.status || c.status === filters.status))

  if (!q) {
    // Filters alone should still work: browsing by state/status with no
    // typed query lists that slice of the index instead of doing nothing.
    if (filters.state || filters.status) {
      const sorted = [...pool].sort((a, b) => a.name.localeCompare(b.name))
      return {
        results: sorted.slice(0, 30).map((company) => ({ company, score: 0, matchedOn: 'your filters' })),
        total: pool.length,
        state: pool.length ? 'results' : 'none',
      }
    }
    return { results: [], total: pool.length, state: 'empty' }
  }

  const idQuery = normaliseId(q)
  const looksLikeId = idQuery.length >= 6 && /\d/.test(idQuery) && !/\s/.test(q)

  const scored = []
  for (const company of pool) {
    let score = 0
    let matchedOn = null

    if (looksLikeId) {
      const id = normaliseId(company.id)
      if (id === idQuery) { score = 200; matchedOn = 'Company number' }
      else if (id.includes(idQuery)) { score = 150; matchedOn = 'Company number' }
    }

    const current = nameScore(q, company.name)
    if (current > score) { score = current; matchedOn = 'Current name' }

    for (const old of company.formerNames ?? []) {
      const s = nameScore(q, old) - 4 // current name wins over former name
      if (s > score) { score = s; matchedOn = `Former name: ${old}` }
    }

    if (score >= 45) scored.push({ company, score: Math.round(score), matchedOn })
  }

  scored.sort((a, b) => b.score - a.score || a.company.name.localeCompare(b.company.name))
  return {
    results: scored.slice(0, 30),
    total: scored.length,
    state: scored.length ? 'results' : 'none',
  }
}

// "Did you mean" suggestions for the no-match state: closest distinct words.
export function suggestions(companies, query, limit = 4) {
  const typed = meaningfulTokens(query)[0]
  if (!typed) return []
  const seen = new Map()
  for (const c of companies) {
    for (const w of meaningfulTokens(c.name)) {
      const d = editDistance(typed, w, 2)
      if (d <= 2 && w !== typed && !seen.has(w)) seen.set(w, d)
    }
  }
  return [...seen.entries()].sort((a, b) => a[1] - b[1]).slice(0, limit).map(([w]) => w)
}
