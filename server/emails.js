// Email content for registrants and the internal team.
import { EVENT, NOTIFY_SUBJECT_PREFIX } from './config.js';
import { googleCalendarUrl, outlookCalendarUrl, icsInvite, ICS_FILENAME } from './calendar.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const netsuiteLabel = (v) => ({ yes: 'Yes', no: 'No' }[v] || 'Not answered');

function layout(inner) {
  return `<!doctype html><html><body style="margin:0;background:#f8fafc;font-family:Inter,Arial,sans-serif;color:#0f172a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:4px;overflow:hidden">
<tr><td style="background-color:#102d43;border-bottom:3px solid #0171bc;padding:20px 28px;color:#ffffff;font-weight:700;font-size:18px;letter-spacing:.02em">TRACKnow</td></tr>
<tr><td style="padding:28px">${inner}</td></tr>
<tr><td style="background:#f6f8fa;color:#686868;padding:16px 28px;font-size:12px">© ${new Date().getFullYear()} TRACKnow. All rights reserved.</td></tr>
</table></td></tr></table></body></html>`;
}

export function confirmationEmail(reg) {
  const first = reg.fullName.split(/\s+/)[0];
  const subject = `You're registered: ${EVENT.title}`;
  const text = [
    `Hi ${first},`,
    '',
    `Thanks for registering. Here are your session details:`,
    '',
    EVENT.title,
    EVENT.subtitle,
    EVENT.when,
    EVENT.format,
    '',
    'JOIN ON ZOOM',
    EVENT.zoom.url,
    `Meeting ID: ${EVENT.zoom.meetingId}`,
    `Passcode: ${EVENT.zoom.passcode}`,
    '',
    'ADD TO YOUR CALENDAR',
    `Google Calendar: ${googleCalendarUrl()}`,
    `Outlook: ${outlookCalendarUrl()}`,
    `(A calendar invite, ${ICS_FILENAME}, is attached for Outlook Desktop and Apple Calendar.)`,
    '',
    'If you have questions in the meantime, just reply to this email.',
    '',
    '— The TRACKnow team',
  ].join('\n');
  const html = layout(`
<h1 style="font-size:22px;margin:0 0 12px">You're registered, ${esc(first)}.</h1>
<p style="font-size:15px;line-height:1.6;color:#475569;margin:0 0 20px">Thanks for registering. We've saved your spot for this live session.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;background:#f8fafc;border:1px solid #e2e8f0;border-radius:4px;margin:0 0 20px"><tr><td style="padding:16px 18px">
<div style="font-weight:700;font-size:16px;margin-bottom:6px">${esc(EVENT.title)}</div>
<div style="color:#475569;font-size:14px;line-height:1.5;margin-bottom:10px">${esc(EVENT.subtitle)}</div>
<div style="color:#0171bc;font-weight:700;font-size:14px">${esc(EVENT.when)}</div>
<div style="color:#475569;font-size:13px;margin-top:4px">${esc(EVENT.format)}</div>
</td></tr></table>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px"><tr>
<td style="padding:0 10px 0 0"><a href="${esc(googleCalendarUrl())}" style="display:inline-block;background:#ffffff;color:#0171bc;border:1px solid #0171bc;border-radius:0;padding:11px 18px;font-size:14px;font-weight:700;text-decoration:none">Add to Google Calendar</a></td>
<td><a href="${esc(outlookCalendarUrl())}" style="display:inline-block;background:#ffffff;color:#0171bc;border:1px solid #0171bc;border-radius:0;padding:11px 18px;font-size:14px;font-weight:700;text-decoration:none">Add to Outlook</a></td>
</tr></table>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border:1px solid #e2e8f0;border-top:3px solid #0171bc;border-radius:0;margin:0 0 20px"><tr><td style="padding:18px 20px">
<div style="font-weight:700;font-size:16px;margin-bottom:12px">Join on Zoom</div>
<a href="${esc(EVENT.zoom.url)}" style="display:inline-block;background:#0171bc;color:#ffffff;border-radius:0;padding:12px 22px;font-size:15px;font-weight:700;text-decoration:none">Join Zoom Meeting</a>
<div style="color:#475569;font-size:14px;line-height:1.7;margin-top:14px">Meeting ID: <strong style="color:#0f172a">${esc(EVENT.zoom.meetingId)}</strong><br>Passcode: <strong style="color:#0f172a">${esc(EVENT.zoom.passcode)}</strong></div>
<div style="color:#64748b;font-size:12px;line-height:1.5;margin-top:10px;word-break:break-all">Or copy this link: ${esc(EVENT.zoom.url)}</div>
</td></tr></table>
<p style="font-size:13px;line-height:1.5;color:#64748b;margin:0 0 16px">A calendar invite (${esc(ICS_FILENAME)}) is attached for Outlook Desktop and Apple Calendar.</p>
<p style="font-size:15px;line-height:1.6;color:#475569;margin:0">Questions in the meantime? Just reply to this email.</p>
<p style="font-size:15px;line-height:1.6;margin:20px 0 0">— The TRACKnow team</p>`);
  const attachments = [{ filename: ICS_FILENAME, content: icsInvite(), contentType: 'text/calendar; charset=utf-8; method=PUBLISH' }];
  return { subject, text, html, attachments };
}

export function notificationEmail(reg, { repeat, host }) {
  const subject = `${NOTIFY_SUBJECT_PREFIX} ${repeat ? 'Repeat registration' : 'New registration'}: ${reg.fullName} (${reg.company})`;
  const rows = [
    ['Name', reg.fullName],
    ['Work email', reg.email],
    ['Company', reg.company],
    ['Company size', reg.companySize || 'Not provided'],
    ['Job title', reg.jobTitle],
    ['Currently using NetSuite?', netsuiteLabel(reg.usingNetSuite)],
    ['Registered at', reg.registeredAt],
    ['Times registered', String(reg.registrationCount)],
    ['Site', host + (reg.isTest ? ' (test / preview address)' : '')],
  ];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  const html = layout(`
<h1 style="font-size:20px;margin:0 0 16px">${repeat ? 'Repeat' : 'New'} webinar registration</h1>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;font-size:14px;border-collapse:collapse">
${rows.map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;color:#475569;border-bottom:1px solid #e2e8f0;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #e2e8f0;font-weight:600">${esc(v)}</td></tr>`).join('')}
</table>`);
  return { subject, text, html };
}
