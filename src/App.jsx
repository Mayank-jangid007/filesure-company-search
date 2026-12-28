import { useEffect, useMemo, useRef, useState } from 'react'
import companies from './companies.json'
import { searchCompanies, suggestions } from './search.js'

// One page, one job: find the right company even when the name is typed
// imperfectly. Layout mirrors a live product page — search first, filters
// second, results as scannable cards that separate near-twins at a glance.

const STATES = [...new Set(companies.map((c) => c.state).filter(Boolean))].sort()
const STATUSES = [...new Set(companies.map((c) => c.status).filter(Boolean))].sort()
const EXAMPLES = ['Chandika Textiles', 'Everline Foods', 'Quilon Agro', companies[0]?.id].filter(Boolean)

function StatusPill({ status }) {
  const tone = status === 'Active' ? 'ok' : status === 'Strike Off' ? 'bad' : 'warn'
  return <span className={`pill ${tone}`}>{status || 'Unknown'}</span>
}

// Highlight the typed words inside a result name so the match is visible.
function Highlight({ text, query }) {
  const words = query.toLowerCase().split(/\s+/).filter((w) => w.length >= 3)
  if (!words.length) return text
  // Escape regex symbols so wrong input like "(" or "a+b" can never crash.
  const safe = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const parts = text.split(new RegExp(`(${safe.join('|')})`, 'ig'))
  return parts.map((p, i) =>
    words.includes(p.toLowerCase()) ? <mark key={i}>{p}</mark> : p)
}

export default function App() {
  const [query, setQuery] = useState('')
  const [state, setState] = useState('')
  const [status, setStatus] = useState('')
  const [selected, setSelected] = useState(null)
  const inputRef = useRef(null)

  const { results, total, state: searchState } = useMemo(
    () => searchCompanies(companies, query, { state, status }),
    [query, state, status])
  const ideas = useMemo(
    () => (searchState === 'none' ? suggestions(companies, query) : []),
    [searchState, query])

  const clearAll = () => { setQuery(''); setState(''); setStatus(''); inputRef.current?.focus() }

  // Escape closes the record summary, like a normal dialog.
  useEffect(() => {
    if (!selected) return
    const onKey = (e) => { if (e.key === 'Escape') setSelected(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected])

  return (
    <div className="page">
      <header className="topbar">
        <a className="brand" href="#" aria-label="FileSure home">
          {/* Simple geometric mark in FileSure's purple family: three
              folded facets, like pages of an official file. */}
          <svg className="logo-mark" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M16 2 29 9.5v13L16 30 3 22.5v-13Z" fill="#6d28d9" />
            <path d="M16 2v28L3 22.5v-13Z" fill="#8b5cf6" />
            <path d="M16 16 29 9.5 16 2 3 9.5Z" fill="#a78bfa" />
            <path d="M11 21.5h10M11 17h7" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          <span className="logo">File<span>Sure</span></span>
        </a>
        <nav aria-label="Primary">
          <a href="#search">Company search</a>
          <a href="#how">How it works</a>
        </nav>
      </header>

      <main>
        <section className="hero" id="search">
          <p className="eyebrow">Official company records, made simple</p>
          <h1>Find any Indian company or LLP</h1>
          <p className="lead">
            Search by current name, former name, or company number.
            Spelling mistakes are fine — we will still try to find the right record.
          </p>

          <div className="searchbox" role="search">
            <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value.slice(0, 200))}
              placeholder="Try a company name, old name, or company number…"
              aria-label="Search companies"
              autoFocus
            />
            {query && <button className="clear" onClick={() => setQuery('')} aria-label="Clear search">×</button>}
          </div>

          <div className="examples">
            <span>Try:</span>
            {EXAMPLES.map((ex) => (
              <button key={ex} onClick={() => setQuery(ex)}>{ex}</button>
            ))}
          </div>

          <div className="filters">
            <label>State
              <select value={state} onChange={(e) => setState(e.target.value)}>
                <option value="">All states</option>
                {STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label>Status
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">All statuses</option>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            {(state || status) && <button className="linkbtn" onClick={clearAll}>Reset filters</button>}
            <span className="count">{companies.length} companies in this index</span>
          </div>
        </section>

        <section className="results" aria-live="polite">
          {searchState === 'empty' && (
            <div className="empty">
              <h2>Start typing to search</h2>
              <p>You do not need the exact registered name. A former name,
                a company number, or even a name with a spelling mistake works.</p>
              <ul>
                <li><strong>Near-twins?</strong> Compare state, status, incorporation date and company number on each card.</li>
                <li><strong>Old name?</strong> Results tell you when a match came from a former name.</li>
                <li><strong>Too many results?</strong> Narrow by state or status above.</li>
              </ul>
            </div>
          )}

          {searchState === 'none' && (
            <div className="empty">
              <h2>No company matched “{query.trim()}”</h2>
              <p>Check the spelling, try fewer words, remove the state/status
                filters, or search by company number instead.</p>
              {ideas.length > 0 && (
                <p>Did you mean{' '}
                  {ideas.map((idea) => (
                    <button key={idea} className="chip" onClick={() => setQuery(idea)}>{idea}</button>
                  ))}
                </p>
              )}
              <button className="linkbtn" onClick={clearAll}>Clear search and filters</button>
            </div>
          )}

          {searchState === 'results' && (
            <>
              <p className="summary">
                {total} {total === 1 ? 'company' : 'companies'} found
                {total > results.length && ` — showing the best ${results.length}`}
              </p>
              <div className="grid">
                {results.map(({ company, matchedOn }, i) => (
                  <article key={company.id} className="card" style={{ '--i': Math.min(i, 12) }}>
                    <div className="card-head">
                      <h3><Highlight text={company.name} query={query} /></h3>
                      <StatusPill status={company.status} />
                    </div>
                    <p className="matched">Matched on {matchedOn}</p>
                    <dl>
                      <div><dt>Company number</dt><dd className="mono">{company.id}</dd></div>
                      <div><dt>Location</dt><dd>{[company.city, company.state].filter(Boolean).join(', ') || '—'}</dd></div>
                      <div><dt>Incorporated</dt><dd>{company.incorporated || '—'}</dd></div>
                      <div><dt>Paid-up capital</dt><dd>{company.paidUpCapital ? `₹${company.paidUpCapital.toLocaleString('en-IN')}` : '—'}</dd></div>
                      {company.activity && <div><dt>Activity</dt><dd>{company.activity}</dd></div>}
                      {company.formerNames?.length > 0 && (
                        <div><dt>Former name</dt><dd>{company.formerNames.join('; ')}</dd></div>
                      )}
                    </dl>
                    <button className="view" onClick={() => setSelected(company)}>
                      View record summary
                    </button>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="how" id="how">
          <h2>How search works</h2>
          <div className="how-grid">
            <div><h3>Forgiving spelling</h3><p>One or two wrong letters, swapped letters, and missing legal suffixes like “Private Limited” still find the company.</p></div>
            <div><h3>Former names included</h3><p>Companies rename. Old names stay searchable, and the result says when a former name matched.</p></div>
            <div><h3>Built to tell twins apart</h3><p>State, status, incorporation date, paid-up capital and company number sit on every card, so similar names never blur together.</p></div>
          </div>
        </section>
      </main>

      <footer>
        <p>Company search built for the FileSure AI Builder Internship project · 600 companies</p>
      </footer>

      {selected && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label={selected.name}
          onClick={() => setSelected(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <button className="clear sheet-x" onClick={() => setSelected(null)} aria-label="Close">×</button>
            <h2>{selected.name}</h2>
            <StatusPill status={selected.status} />
            <dl className="sheet-dl">
              <div><dt>Company number</dt><dd className="mono">{selected.id}</dd></div>
              <div><dt>Location</dt><dd>{[selected.city, selected.state].filter(Boolean).join(', ')}</dd></div>
              <div><dt>Incorporated</dt><dd>{selected.incorporated}</dd></div>
              <div><dt>Paid-up capital</dt><dd>{selected.paidUpCapital ? `₹${selected.paidUpCapital.toLocaleString('en-IN')}` : '—'}</dd></div>
              {selected.formerNames?.length > 0 &&
                <div><dt>Former names</dt><dd>{selected.formerNames.join('; ')}</dd></div>}
            </dl>
            <p className="note">On the live product this summary would link to master data,
              directors, financials, filings and original MCA documents.</p>
          </div>
        </div>
      )}
    </div>
  )
}
