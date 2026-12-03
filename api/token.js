// GET /api/token — a signed, short-lived token the registration form must send back.
import { issueToken } from '../server/guard.js';

const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

export async function GET() {
  try {
    return new Response(JSON.stringify({ token: issueToken() }), { status: 200, headers });
  } catch (err) {
    console.error('Token issue failed', err);
    return new Response(JSON.stringify({ error: 'Registration is temporarily unavailable.' }), { status: 500, headers });
  }
}
