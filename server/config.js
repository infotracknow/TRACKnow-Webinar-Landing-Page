// Shared settings for the webinar registration API.
// Everything secret comes from environment variables (see .env.example).

export const EVENT = {
  id: 'procurementwebinar',
  name: 'TRACKnow Procurement Webinar', // internal series name, used for the team notification prefix
  title: 'Claude vs. ChatGPT for Your ERP: Which Delivers Business Value?',
  subtitle: 'Explore procurement automation and scheduled reporting with TRACKnow PR.',
  when: 'Friday, December 18, 2026, 11:00 AM – 12:00 PM PST',
  startsAt: '2026-12-18T11:00:00-08:00',
  startUtc: '2026-12-18T19:00:00Z',
  endUtc: '2026-12-18T20:00:00Z', // calendar block: 45-minute session plus Q&A
  durationMinutes: 45,
  format: 'Live Executive Session • 45 Mins + Q&A',
  zoom: {
    url: 'https://us02web.zoom.us/j/88038416603?pwd=cjvbaJxyjwZpW6gNhsRZOWVCYYfq1G.1',
    meetingId: '880 3841 6603',
    passcode: '205335',
  },
};

// Every record this API writes lives under this prefix, so it never mixes
// with leads or files from any other site that shares the storage account.
export const STORAGE_PREFIX = `webinar-registrations/${EVENT.id}/`;

export const NOTIFY_SUBJECT_PREFIX = '[TRACKnow Procurement Webinar]';

// Running on Vercel (production or preview) rather than on a developer's machine.
export const onVercel = () => Boolean(process.env.VERCEL);

export const env = (name) => (process.env[name] || '').trim();
