// Shared settings for the webinar registration API.
// Everything secret comes from environment variables (see .env.example).

export const EVENT = {
  id: 'procurementwebinar',
  name: 'TRACKnow Procurement Webinar',
  title: 'When ERPs Aren’t Built for Agentic AI, What Are Your Options?',
  when: 'August 27, 2026 · 11:00 AM PST',
  startsAt: '2026-08-27T11:00:00-07:00',
  durationMinutes: 60,
};

// Every record this API writes lives under this prefix, so it never mixes
// with leads or files from any other site that shares the storage account.
export const STORAGE_PREFIX = `webinar-registrations/${EVENT.id}/`;

export const NOTIFY_SUBJECT_PREFIX = '[TRACKnow Procurement Webinar]';

// Running on Vercel (production or preview) rather than on a developer's machine.
export const onVercel = () => Boolean(process.env.VERCEL);

export const env = (name) => (process.env[name] || '').trim();
