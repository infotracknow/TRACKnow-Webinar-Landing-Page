import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Loader2, RefreshCw, Search, TriangleAlert, Users } from 'lucide-react';
import logoImg from '../assets/logo.png';

const API = `${import.meta.env.BASE_URL}api/registrations`;
const SIZE_ORDER = ['1–10', '11–50', '51–200', '201–500', '500+'];
const NO_SIZE = 'Not provided';
const TOKEN_KEY = 'registrations-token';

const readToken = () => {
  try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
};
const saveToken = (t) => {
  try { t ? sessionStorage.setItem(TOKEN_KEY, t) : sessionStorage.removeItem(TOKEN_KEY); } catch { /* private mode */ }
};

const sizeOf = (r) => r.companySize || NO_SIZE;
const netsuite = (v) => ({ yes: 'Yes', no: 'No' }[v] || '');
const when = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const formatWhen = (iso) => (iso && !Number.isNaN(Date.parse(iso)) ? when.format(new Date(iso)) : '—');

// Quote values with commas, quotes or line breaks, and defuse spreadsheet formulas (=, +, -, @).
function csvCell(value) {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function buildCsv(rows) {
  const header = ['Submitted Date', 'Submitted Time (UTC)', 'Full Name', 'Work Email', 'Company', 'Company Size', 'Job Title', 'Using NetSuite', 'Times Registered'];
  const lines = [header, ...rows.map((r) => [
    r.submittedAt.slice(0, 10),
    r.submittedAt.slice(11, 19),
    r.fullName,
    r.email,
    r.company,
    r.companySize,
    r.jobTitle,
    netsuite(r.usingNetSuite),
    r.timesRegistered,
  ])];
  return `${String.fromCharCode(0xfeff)}${lines.map((l) => l.map(csvCell).join(',')).join('\r\n')}\r\n`;
}

export default function Registrations() {
  const [state, setState] = useState('loading'); // loading | ready | error | locked
  const [rows, setRows] = useState([]);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [size, setSize] = useState('all');
  const [tokenInput, setTokenInput] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Pure request: no state is touched here.
  const request = useCallback(async () => {
    const token = readToken();
    try {
      const res = await fetch(API, {
        cache: 'no-store',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json().catch(() => ({}));
      return { status: res.status, ok: res.ok && data.ok, data, hadToken: Boolean(token) };
    } catch {
      return { network: true };
    }
  }, []);

  const apply = useCallback((r) => {
    if (r.network) {
      setMessage('Could not reach the server. Check your connection and try again.');
      setState('error');
    } else if (r.status === 401) {
      saveToken('');
      setMessage(r.hadToken ? 'That access token was not accepted.' : '');
      setState('locked');
    } else if (!r.ok) {
      setMessage(r.data.error || 'Could not load registrations.');
      setState('error');
    } else {
      setRows(r.data.registrations || []);
      setState('ready');
    }
  }, []);

  useEffect(() => { request().then(apply); }, [request, apply]);

  const reload = () => {
    setRefreshing(true);
    request().then(apply).finally(() => setRefreshing(false));
  };

  const retry = () => {
    setState('loading');
    request().then(apply);
  };

  const bySize = useMemo(() => {
    const counts = new Map();
    for (const r of rows) counts.set(sizeOf(r), (counts.get(sizeOf(r)) || 0) + 1);
    const ordered = [...SIZE_ORDER, NO_SIZE].filter((s) => counts.has(s)).map((s) => [s, counts.get(s)]);
    const extra = [...counts].filter(([s]) => !SIZE_ORDER.includes(s) && s !== NO_SIZE);
    return [...ordered, ...extra];
  }, [rows]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (size !== 'all' && sizeOf(r) !== size) return false;
      if (!q) return true;
      return [r.fullName, r.email, r.company].some((v) => String(v).toLowerCase().includes(q));
    });
  }, [rows, query, size]);

  const filtered = query.trim() !== '' || size !== 'all';

  const exportCsv = () => {
    const blob = new Blob([buildCsv(visible)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `webinar-registrations${filtered ? '-filtered' : ''}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const unlock = (e) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    saveToken(tokenInput.trim());
    setTokenInput('');
    setState('loading');
    request().then(apply);
  };

  return (
    <div className="rg">
      <header className="rg-bar">
        <div className="rg-wrap rg-bar-inner">
          <img src={logoImg} alt="TRACKnow" height="34" />
          <span className="rg-bar-title">Webinar registrations</span>
        </div>
      </header>

      <main className="rg-wrap rg-main">
        {state === 'locked' && (
          <form className="rg-panel rg-lock" onSubmit={unlock}>
            <h1>Access token required</h1>
            <p>Enter the access token to view registrations.</p>
            {message && <div role="alert" className="rg-alert"><TriangleAlert size={16} aria-hidden="true" /> {message}</div>}
            <label htmlFor="rg-token" className="rg-label">Access token</label>
            <input id="rg-token" className="rg-input" type="password" autoComplete="off" value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} />
            <button type="submit" className="rg-btn rg-btn-primary">Continue</button>
          </form>
        )}

        {state !== 'locked' && (
          <>
            <div className="rg-head">
              <div>
                <p className="rg-eyebrow">Claude vs. ChatGPT for Your ERP · Dec 18, 2026</p>
                <h1>Registrations</h1>
              </div>
              <div className="rg-actions">
                <button type="button" className="rg-btn" onClick={reload} disabled={refreshing}>
                  <RefreshCw size={16} className={refreshing ? 'rg-spin' : ''} aria-hidden="true" /> Refresh
                </button>
                <button type="button" className="rg-btn rg-btn-primary" onClick={exportCsv} disabled={state !== 'ready' || visible.length === 0}>
                  <Download size={16} aria-hidden="true" /> Export CSV{filtered ? ` (${visible.length})` : ''}
                </button>
              </div>
            </div>

            {state === 'loading' && (
              <div className="rg-panel rg-center" role="status"><Loader2 size={22} className="rg-spin" aria-hidden="true" /> Loading registrations…</div>
            )}

            {state === 'error' && (
              <div className="rg-panel rg-center" role="alert">
                <TriangleAlert size={22} aria-hidden="true" />
                <strong>{message}</strong>
                <button type="button" className="rg-btn" onClick={retry}>Try again</button>
              </div>
            )}

            {state === 'ready' && (
              <>
                <section className="rg-summary" aria-label="Summary">
                  <div className="rg-total">
                    <Users size={22} aria-hidden="true" />
                    <div>
                      <span className="rg-total-n">{rows.length}</span>
                      <span className="rg-total-l">Total registrations</span>
                    </div>
                  </div>
                  <div className="rg-sizes">
                    <span className="rg-total-l">By company size</span>
                    <ul>
                      {bySize.length === 0 && <li className="rg-muted">—</li>}
                      {bySize.map(([label, n]) => (
                        <li key={label}><span>{label}</span><strong>{n}</strong></li>
                      ))}
                    </ul>
                  </div>
                </section>

                <div className="rg-controls">
                  <div className="rg-search">
                    <Search size={16} aria-hidden="true" />
                    <input
                      type="search"
                      className="rg-input"
                      placeholder="Search name, email or company"
                      aria-label="Search by name, email or company"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </div>
                  <select className="rg-input rg-select" aria-label="Filter by company size" value={size} onChange={(e) => setSize(e.target.value)}>
                    <option value="all">All company sizes</option>
                    {bySize.map(([label]) => <option key={label} value={label}>{label}</option>)}
                  </select>
                  <span className="rg-count" aria-live="polite">{filtered ? `${visible.length} of ${rows.length}` : `${rows.length}`} shown</span>
                </div>

                {rows.length === 0 ? (
                  <div className="rg-panel rg-center"><strong>No registrations yet</strong><span className="rg-muted">New sign-ups will appear here.</span></div>
                ) : visible.length === 0 ? (
                  <div className="rg-panel rg-center"><strong>No matches</strong><span className="rg-muted">Try a different search or filter.</span></div>
                ) : (
                  <div className="rg-table-wrap">
                    <table className="rg-table">
                      <thead>
                        <tr>
                          <th scope="col">Submitted</th>
                          <th scope="col">Name</th>
                          <th scope="col">Email</th>
                          <th scope="col">Company</th>
                          <th scope="col">Size</th>
                          <th scope="col">Job title</th>
                          <th scope="col">NetSuite</th>
                          <th scope="col">Times</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visible.map((r) => (
                          <tr key={r.email}>
                            <td data-label="Submitted" title={r.submittedAt ? `${r.submittedAt} (UTC)` : ''}>{formatWhen(r.submittedAt)}</td>
                            <td data-label="Name">{r.fullName}{r.isTest && <span className="rg-tag">test</span>}</td>
                            <td data-label="Email"><a href={`mailto:${r.email}`}>{r.email}</a></td>
                            <td data-label="Company">{r.company}</td>
                            <td data-label="Size">{r.companySize || <span className="rg-muted">—</span>}</td>
                            <td data-label="Job title">{r.jobTitle}</td>
                            <td data-label="NetSuite">{netsuite(r.usingNetSuite) || <span className="rg-muted">—</span>}</td>
                            <td data-label="Times">{r.timesRegistered > 1 ? `×${r.timesRegistered}` : '1'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
