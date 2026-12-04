// Sends email over SMTP with nodemailer (same variables as the techmantranow-website repo):
// SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM.
// Gmail / Google Workspace: smtp.gmail.com, 587, and a Google app password.
// On a developer machine without SMTP settings, messages are written to .data/outbox/ instead of being sent.
import nodemailer from 'nodemailer';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { env, onVercel } from './config.js';

export const mailConfigured = () => Boolean(env('SMTP_HOST') && env('SMTP_USER') && env('SMTP_PASSWORD'));
export const senderAddress = () => env('SMTP_FROM') || env('SMTP_USER');

let transport;
function smtpTransport() {
  if (!transport) {
    const port = Number(env('SMTP_PORT') || 587);
    transport = nodemailer.createTransport({
      host: env('SMTP_HOST'),
      port,
      secure: port === 465, // 587 upgrades with STARTTLS
      requireTLS: port !== 465,
      auth: { user: env('SMTP_USER'), pass: env('SMTP_PASSWORD').replace(/\s+/g, '') },
    });
  }
  return transport;
}

// "TRACKnow <webinars@example.com>" is used as written; a bare address gets the TRACKnow name.
const fromHeader = () => {
  const from = senderAddress();
  return from.includes('<') ? from : `TRACKnow <${from}>`;
};

// attachments: [{ filename, content, contentType }]
export async function sendMail({ to, replyTo, subject, text, html, tag, attachments }) {
  if (!mailConfigured()) {
    if (onVercel()) throw new Error('SMTP_HOST, SMTP_USER or SMTP_PASSWORD is not set');
    const dir = path.resolve(process.cwd(), '.data', 'outbox');
    await mkdir(dir, { recursive: true });
    const file = path.join(dir, `${Date.now()}-${tag || 'mail'}.html`);
    const header = `<!-- To: ${[].concat(to).join(', ')} | Reply-To: ${replyTo || ''} | Subject: ${subject} -->\n`;
    await writeFile(file, header + html);
    for (const a of attachments || []) await writeFile(path.join(dir, `${Date.now()}-${tag || 'mail'}-${a.filename}`), a.content);
    console.log(`[webinar mail, not sent] ${subject} -> ${[].concat(to).join(', ')} (${file})`);
    return { id: 'local-outbox', via: 'outbox' };
  }
  const info = await smtpTransport().sendMail({ from: fromHeader(), to, replyTo, subject, text, html, attachments });
  return { id: info.messageId, via: 'smtp' };
}
