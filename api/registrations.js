// GET /api/registrations — data for the hidden dashboard at /internal/registrations.
// Reads the existing registration records (no separate store, no schema change), newest first.
// Access is controlled only by server/adminGuard.js (open unless ENABLE_REGISTRATIONS_AUTH=true).
import { adminGuard, jsonResponse, authEnabled } from '../server/adminGuard.js';
import { listRegistrations } from '../server/storage.js';

// Only the fields the dashboard shows; technical fields (user agent, host, email status) stay private.
const pick = (r) => ({
  submittedAt: r.firstRegisteredAt || r.registeredAt || '',
  lastRegisteredAt: r.registeredAt || '',
  fullName: r.fullName || '',
  email: r.email || '',
  company: r.company || '',
  companySize: r.companySize || '',
  jobTitle: r.jobTitle || '',
  usingNetSuite: r.usingNetSuite || '',
  timesRegistered: r.registrationCount || 1,
  isTest: Boolean(r.isTest),
});

export async function GET(request) {
  const denied = adminGuard(request);
  if (denied) return denied;
  try {
    const registrations = (await listRegistrations())
      .map(pick)
      .sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : a.submittedAt > b.submittedAt ? -1 : 0));
    return jsonResponse(200, { ok: true, count: registrations.length, authEnabled: authEnabled(), registrations });
  } catch (err) {
    console.error('Registrations read failed', err);
    return jsonResponse(500, { ok: false, error: 'Could not read registrations.' });
  }
}
