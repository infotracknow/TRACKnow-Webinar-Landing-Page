// GET /api/export — registrations as a CSV download, protected by ADMIN_TOKEN.
//   Auth:    ?token=<ADMIN_TOKEN>  or  Authorization: Bearer <ADMIN_TOKEN>
//   Filter:  ?from=YYYY-MM-DD&to=YYYY-MM-DD  (inclusive, UTC, by submission date; both optional)
// The submission date is the first time the person registered.
import { timingSafeEqual } from 'node:crypto';
import { env } from '../server/config.js';
import { listRegistrations } from '../server/storage.js';

const baseHeaders = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
const fail = (status, error) =>
  new Response(JSON.stringify({ ok: false, error }), {
    status,
    headers: { ...baseHeaders, 'Content-Type': 'application/json' },
  });

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (s) => DATE_RE.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) &&
  new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

function tokenMatches(given, expected) {
  const a = Buffer.from(String(given));
  const b = Buffer.from(String(expected));
  return a.length === b.length && timingSafeEqual(a, b);
}

// Quotes values containing commas, quotes or line breaks, and neutralises spreadsheet
// formulas (=, +, -, @) so a hostile registration cannot run code when opened in Excel.
function csvCell(value) {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const BOM = String.fromCharCode(0xfeff); // lets Excel detect UTF-8
const netsuite = (v) => ({ yes: 'Yes', no: 'No' }[v] || '');

export async function GET(request) {
  const expected = env('ADMIN_TOKEN');
  if (!expected) return fail(503, 'Export is not configured.');

  const url = new URL(request.url);
  const auth = request.headers.get('authorization') || '';
  const given = /^Bearer\s+(.+)$/i.exec(auth)?.[1]?.trim() || url.searchParams.get('token') || '';
  if (!given || !tokenMatches(given, expected)) return fail(401, 'Unauthorized.');

  const from = url.searchParams.get('from') || '';
  const to = url.searchParams.get('to') || '';
  if ((from && !validDate(from)) || (to && !validDate(to))) return fail(400, 'Use from/to in YYYY-MM-DD format.');
  if (from && to && from > to) return fail(400, '"from" must not be after "to".');

  let records;
  try {
    records = await listRegistrations();
  } catch (err) {
    console.error('Export failed', err);
    return fail(500, 'Could not read registrations.');
  }

  const rows = records
    .map((r) => ({ r, at: r.firstRegisteredAt || r.registeredAt || '' }))
    .filter(({ at }) => {
      const day = at.slice(0, 10);
      if (from && (!day || day < from)) return false;
      if (to && (!day || day > to)) return false;
      return true;
    })
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));

  const header = ['Submitted Date', 'Submitted Time (UTC)', 'Full Name', 'Work Email', 'Company', 'Company Size', 'Job Title', 'Using NetSuite'];
  const lines = [header, ...rows.map(({ r, at }) => [
    at.slice(0, 10),
    at.slice(11, 19),
    r.fullName,
    r.email,
    r.company,
    r.companySize,
    r.jobTitle,
    netsuite(r.usingNetSuite),
  ])].map((cols) => cols.map(csvCell).join(','));

  const suffix = from || to ? `_${from || 'start'}_to_${to || 'latest'}` : '';
  return new Response(`${BOM}${lines.join('\r\n')}\r\n`, {
    status: 200,
    headers: {
      ...baseHeaders,
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="webinar-registrations${suffix}.csv"`,
    },
  });
}
