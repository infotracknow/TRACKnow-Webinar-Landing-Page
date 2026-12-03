// Email content for registrants and the internal team.
import { EVENT, NOTIFY_SUBJECT_PREFIX } from './config.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const netsuiteLabel = (v) => ({ yes: 'Yes', no: 'No' }[v] || 'Not answered');

function layout(inner) {
  return `<!doctype html><html><body style="margin:0;background:#f8fafc;font-family:Inter,Arial,sans-serif;color:#0f172a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden">
<tr><td style="background:linear-gradient(45deg,#1d4ed8,#2563eb,#3b82f6);background-color:#2563eb;padding:20px 28px;color:#ffffff;font-weight:700;font-size:18px;letter-spacing:.02em">TRACKnow</td></tr>
<tr><td style="padding:28px">${inner}</td></tr>
<tr><td style="background:#0f172a;color:rgba(255,255,255,.6);padding:16px 28px;font-size:12px">© ${new Date().getFullYear()} TRACKnow. All rights reserved.</td></tr>
</table></td></tr></table></body></html>`;
}

export function confirmationEmail(reg) {
  const first = reg.fullName.split(/\s+/)[0];
  const subject = `You're registered: ${EVENT.name}`;
  const text = [
    `Hi ${first},`,
    '',
    `Thanks for registering for the ${EVENT.name}.`,
    '',
    EVENT.title,
    EVENT.when,
    '',
    'We will email your joining link before the session.',
    'If you have questions in the meantime, just reply to this email.',
    '',
    '— The TRACKnow team',
  ].join('\n');
  const html = layout(`
<h1 style="font-size:22px;margin:0 0 12px">You're registered, ${esc(first)}.</h1>
<p style="font-size:15px;line-height:1.6;color:#475569;margin:0 0 20px">Thanks for registering for the ${esc(EVENT.name)}. We've saved your spot.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin:0 0 20px"><tr><td style="padding:16px 18px">
<div style="font-weight:700;font-size:16px;margin-bottom:6px">${esc(EVENT.title)}</div>
<div style="color:#2563eb;font-weight:700;font-size:14px">${esc(EVENT.when)}</div>
</td></tr></table>
<p style="font-size:15px;line-height:1.6;color:#475569;margin:0 0 12px">We will email your joining link before the session.</p>
<p style="font-size:15px;line-height:1.6;color:#475569;margin:0">Questions in the meantime? Just reply to this email.</p>
<p style="font-size:15px;line-height:1.6;margin:20px 0 0">— The TRACKnow team</p>`);
  return { subject, text, html };
}

export function notificationEmail(reg, { repeat, host }) {
  const subject = `${NOTIFY_SUBJECT_PREFIX} ${repeat ? 'Repeat registration' : 'New registration'}: ${reg.fullName} (${reg.company})`;
  const rows = [
    ['Name', reg.fullName],
    ['Work email', reg.email],
    ['Company', reg.company],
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
