// Server-side validation. The same rules run in the browser for inline messages,
// but only this copy is trusted.
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

const clean = (value, max) =>
  Array.from(String(value ?? ''), (ch) => (ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127 ? ' ' : ch))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);

export function validateRegistration(body) {
  const data = {
    fullName: clean(body.fullName, 120),
    email: clean(body.email, 200).toLowerCase(),
    company: clean(body.company, 160),
    jobTitle: clean(body.jobTitle, 120),
    usingNetSuite: ['yes', 'no'].includes(body.usingNetSuite) ? body.usingNetSuite : '',
  };
  const errors = {};
  if (data.fullName.length < 2) errors.fullName = 'Please enter your full name.';
  if (!EMAIL_RE.test(data.email)) errors.email = 'Please enter a valid work email address.';
  if (data.company.length < 2) errors.company = 'Please enter your company.';
  if (data.jobTitle.length < 2) errors.jobTitle = 'Please enter your job title.';
  if (body.usingNetSuite && !data.usingNetSuite) errors.usingNetSuite = 'Please choose Yes or No.';
  return { data, errors };
}
