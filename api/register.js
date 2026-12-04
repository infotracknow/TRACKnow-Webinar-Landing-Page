// POST /api/register — saves a webinar registration and sends the two emails.
// Body (JSON): { fullName, email, company, companySize ('1–10'|'11–50'|'51–200'|'201–500'|'500+'), jobTitle, usingNetSuite: 'yes'|'no'|'', formToken, website }
import crypto from 'node:crypto';
import { EVENT, env } from '../server/config.js';
import { checkToken, allowSubmission } from '../server/guard.js';
import { readJson, writeJson } from '../server/storage.js';
import { validateRegistration } from '../server/validate.js';
import { sendMail, senderAddress } from '../server/mailer.js';
import { confirmationEmail, notificationEmail } from '../server/emails.js';
import { calendarLinks } from '../server/calendar.js';

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  });

const emailKey = (email) => crypto.createHash('sha256').update(email).digest('hex').slice(0, 32);

export async function POST(request) {
  if (!(request.headers.get('content-type') || '').includes('application/json')) {
    return json(415, { ok: false, error: 'Please send the form as JSON.' });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { ok: false, error: 'The request could not be read.' });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return json(400, { ok: false, error: 'The request could not be read.' });
  }

  // Hidden field that people never fill in: report success so bots learn nothing.
  if (body.website) return json(200, { ok: true });

  let tokenProblem;
  try {
    tokenProblem = checkToken(body.formToken);
  } catch (err) {
    console.error('Token check failed', err);
    return json(500, { ok: false, error: 'Registration is temporarily unavailable. Please try again later.' });
  }
  if (tokenProblem === 'too-fast') return json(200, { ok: true });
  if (tokenProblem) {
    return json(400, { ok: false, code: 'token', error: 'This form has expired. Please reload the page and try again.' });
  }

  const { data, errors } = validateRegistration(body);
  if (Object.keys(errors).length) return json(400, { ok: false, errors });

  try {
    if (!(await allowSubmission(request))) {
      return json(429, { ok: false, error: 'Too many registrations from this connection. Please try again in an hour.' });
    }
  } catch (err) {
    console.error('Rate limit check failed', err); // fail open: never lose a real registration over a counter
  }

  const host = (request.headers.get('x-forwarded-host') || request.headers.get('host') || '').toLowerCase().slice(0, 120);
  const now = new Date().toISOString();
  const recordPath = `${emailKey(data.email)}.json`;

  let record;
  let repeat;
  try {
    const existing = await readJson(recordPath);
    repeat = Boolean(existing);
    record = {
      ...(existing || {}),
      ...data,
      event: EVENT.id,
      firstRegisteredAt: existing?.firstRegisteredAt || now,
      registeredAt: now,
      registrationCount: (existing?.registrationCount || 0) + 1,
      siteHost: host,
      isTest: /(^|\.)staging\.|\.vercel\.app$|^localhost|^127\.0\.0\.1/.test(host),
      userAgent: (request.headers.get('user-agent') || '').slice(0, 300),
    };
    await writeJson(recordPath, record);
  } catch (err) {
    console.error('Registration storage failed', err);
    return json(500, { ok: false, error: 'We could not save your registration. Please try again in a moment.' });
  }

  const notifyTo = env('WEBINAR_NOTIFY_TO')
    ? env('WEBINAR_NOTIFY_TO').split(',').map((s) => s.trim()).filter(Boolean)
    : [senderAddress() || 'team@localhost'];

  const [confirmation, notification] = await Promise.allSettled([
    sendMail({ to: data.email, replyTo: notifyTo[0], tag: 'webinar-confirmation', ...confirmationEmail(record) }),
    sendMail({ to: notifyTo, replyTo: data.email, tag: 'webinar-notification', ...notificationEmail(record, { repeat, host }) }),
  ]);
  const status = (r) => (r.status === 'fulfilled' ? (r.value?.via === 'outbox' ? 'local outbox (not sent)' : 'sent') : `failed: ${r.reason?.message}`);
  if (confirmation.status === 'rejected') console.error('Confirmation email failed', confirmation.reason);
  if (notification.status === 'rejected') console.error('Notification email failed', notification.reason);

  try {
    await writeJson(recordPath, { ...record, emailStatus: { confirmation: status(confirmation), notification: status(notification) } });
  } catch (err) {
    console.error('Could not record email status', err);
  }

  return json(200, { ok: true, confirmationSent: confirmation.status === 'fulfilled', calendar: calendarLinks() });
}
