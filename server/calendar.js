// Add-to-calendar links and the .ics invite for the webinar. Pure functions, no I/O.
import { EVENT } from './config.js';

const compact = (iso) => iso.replace(/[-:]/g, '').replace(/\.\d+/, ''); // 2026-12-18T19:00:00Z -> 20261218T190000Z

export function calendarDescription() {
  return [
    'Practical takeaways for your ERP and procurement teams:',
    '- Claude vs. ChatGPT in real ERP workflows: side-by-side performance on actual NetSuite tasks',
    '- Procurement automation in action: a live walkthrough of TRACKnow PR from request to approval',
    '',
    'Join Zoom Meeting:',
    EVENT.zoom.url,
    `Meeting ID: ${EVENT.zoom.meetingId}`,
    `Passcode: ${EVENT.zoom.passcode}`,
  ].join('\n');
}

export function googleCalendarUrl() {
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: EVENT.title,
    dates: `${compact(EVENT.startUtc)}/${compact(EVENT.endUtc)}`,
    details: calendarDescription(),
    location: EVENT.zoom.url,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export function outlookCalendarUrl() {
  const q = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: EVENT.title,
    startdt: EVENT.startUtc,
    enddt: EVENT.endUtc,
    body: calendarDescription(),
    location: EVENT.zoom.url,
  });
  return `https://outlook.office.com/calendar/0/deeplink/compose?${q}`;
}

export const calendarLinks = () => ({ google: googleCalendarUrl(), outlook: outlookCalendarUrl() });

// RFC 5545: escape text, CRLF line ends, fold lines at 75 octets.
const icsText = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

function fold(line) {
  const out = [];
  let current = '';
  let bytes = 0;
  for (const ch of line) {
    const size = Buffer.byteLength(ch);
    if (bytes + size > (out.length ? 74 : 75)) {
      out.push(current);
      current = '';
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  out.push(current);
  return out.join('\r\n ');
}

export const ICS_FILENAME = 'tracknow-webinar-dec18.ics';

export function icsInvite() {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TRACKnow//Procurement Webinar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${EVENT.id}-${compact(EVENT.startUtc)}@tracknow.ai`,
    `DTSTAMP:${compact(new Date().toISOString())}`,
    `DTSTART:${compact(EVENT.startUtc)}`,
    `DTEND:${compact(EVENT.endUtc)}`,
    `SUMMARY:${icsText(EVENT.title)}`,
    `DESCRIPTION:${icsText(calendarDescription())}`,
    `LOCATION:${icsText(EVENT.zoom.url)}`,
    `URL:${EVENT.zoom.url}`,
    'STATUS:CONFIRMED',
    'TRANSP:OPAQUE',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText(`Starting in 15 minutes: ${EVENT.title}`)}`,
    'TRIGGER:-PT15M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
