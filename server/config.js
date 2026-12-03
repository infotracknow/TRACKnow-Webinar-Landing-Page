// Shared settings for the webinar registration API.
// Everything secret comes from environment variables (see .env.example).

export const EVENT = {
  id: 'procurementwebinar',
  name: 'TRACKnow Procurement Webinar', // internal series name, used for the team notification prefix
  title: 'Claude vs. ChatGPT for Your ERP: Which Delivers Business Value?',
  subtitle: 'Explore procurement automation and scheduled reporting with TRACKnow PR.',
  when: 'December 18, 2026 · 11:00 AM PST',
  startsAt: '2026-12-18T11:00:00-08:00',
  durationMinutes: 45,
  format: 'Live Executive Session • 45 Mins + Q&A',
};

// Every record this API writes lives under this prefix, so it never mixes
// with leads or files from any other site that shares the storage account.
export const STORAGE_PREFIX = `webinar-registrations/${EVENT.id}/`;

export const NOTIFY_SUBJECT_PREFIX = '[TRACKnow Procurement Webinar]';

// Running on Vercel (production or preview) rather than on a developer's machine.
export const onVercel = () => Boolean(process.env.VERCEL);

export const env = (name) => (process.env[name] || '').trim();
