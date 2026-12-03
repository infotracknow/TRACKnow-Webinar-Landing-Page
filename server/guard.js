// Spam protection without third-party scripts:
// - The page fetches a signed token from /api/token and sends it back with the form.
//   A token is valid from a few seconds (faster than a person can type) to a few hours.
// - A hidden "website" field that people never fill in.
// - A per-connection hourly limit (the IP is stored only as a keyed hash).
import crypto from 'node:crypto';
import { env, onVercel } from './config.js';
import { readJson, writeJson } from './storage.js';

export const LIMITS = {
  tokenMinAgeMs: 3000,
  tokenMaxAgeMs: 6 * 60 * 60 * 1000,
  perIpPerHour: Number(env('WEBINAR_MAX_PER_IP_HOUR') || 5),
};

function secret() {
  const value = env('WEBINAR_TOKEN_SECRET');
  if (value) return crypto.createHash('sha256').update('tracknow-webinar:' + value).digest();
  if (onVercel()) throw new Error('WEBINAR_TOKEN_SECRET is not set');
  return crypto.createHash('sha256').update('tracknow-webinar:local-development-only').digest();
}

const sign = (value) => crypto.createHmac('sha256', secret()).update(value).digest('base64url');
export const hashKey = (value) => sign('key:' + value).slice(0, 32);

export function issueToken(now = Date.now()) {
  const payload = `${now}.${crypto.randomBytes(9).toString('base64url')}`;
  return `${payload}.${sign(payload)}`;
}

// Returns null for a valid token, otherwise a short reason.
export function checkToken(token, now = Date.now()) {
  if (typeof token !== 'string' || token.length > 200) return 'missing';
  const parts = token.split('.');
  if (parts.length !== 3) return 'malformed';
  const [issued, nonce, sig] = parts;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(`${issued}.${nonce}`));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return 'bad-signature';
  const age = now - Number(issued);
  if (!Number.isFinite(age) || age < 0) return 'bad-time';
  if (age < LIMITS.tokenMinAgeMs) return 'too-fast';
  if (age > LIMITS.tokenMaxAgeMs) return 'expired';
  return null;
}

export function clientIp(request) {
  const fwd = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  return fwd || request.headers.get('x-real-ip') || 'unknown';
}

// Counts this submission against the connection's hourly limit. Returns true if allowed.
export async function allowSubmission(request, now = Date.now()) {
  const hour = new Date(now).toISOString().slice(0, 13);
  const path = `_guard/ip/${hour}/${hashKey(clientIp(request))}.json`;
  const current = (await readJson(path))?.count || 0;
  if (current >= LIMITS.perIpPerHour) return false;
  await writeJson(path, { count: current + 1, updatedAt: new Date(now).toISOString() });
  return true;
}
