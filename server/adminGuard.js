// The one place that decides who may read the registrations dashboard data.
//
// OFF by default: with ENABLE_REGISTRATIONS_AUTH unset (or anything other than "true")
// the check is skipped and the data is open to anyone who knows the URL.
// To turn protection on, set in Vercel -> Settings -> Environment Variables, then redeploy:
//   ENABLE_REGISTRATIONS_AUTH = true
//   ADMIN_TOKEN               = <a long random string>
// Requests must then send "Authorization: Bearer <ADMIN_TOKEN>" (the dashboard asks for the
// token once and sends it for you). It fails closed: if protection is on but ADMIN_TOKEN is
// missing, every request is refused.
import { timingSafeEqual } from 'node:crypto';
import { env } from './config.js';

export const authEnabled = () => env('ENABLE_REGISTRATIONS_AUTH').toLowerCase() === 'true';

export const privateHeaders = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
};

export const jsonResponse = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { ...privateHeaders, 'Content-Type': 'application/json' } });

const same = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};

// Returns null when the request may proceed, or a ready-made error Response when it may not.
export function adminGuard(request) {
  if (!authEnabled()) return null;
  const expected = env('ADMIN_TOKEN');
  if (!expected) return jsonResponse(503, { ok: false, error: 'Access is not configured.' });
  // Header only: tokens in URLs end up in browser history and server logs.
  const given = /^Bearer\s+(.+)$/i.exec(request.headers.get('authorization') || '')?.[1]?.trim() || '';
  if (!given || !same(given, expected)) return jsonResponse(401, { ok: false, error: 'Unauthorized.', authRequired: true });
  return null;
}
