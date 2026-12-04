import { useEffect, useRef, useState } from 'react';
import { ArrowDown, CalendarPlus, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

// Same-origin API, relative to wherever the page is served (/procurementwebinar/).
const API = `${import.meta.env.BASE_URL}api`;

const COMPANY_SIZES = ['1–10', '11–50', '51–200', '201–500', '500+'];
const EMPTY = { fullName: '', email: '', company: '', companySize: '', jobTitle: '', usingNetSuite: '' };
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

function validate(v) {
  const e = {};
  if (v.fullName.trim().length < 2) e.fullName = 'Please enter your full name.';
  if (!EMAIL_RE.test(v.email.trim())) e.email = 'Please enter a valid work email address.';
  if (v.company.trim().length < 2) e.company = 'Please enter your company.';
  if (!COMPANY_SIZES.includes(v.companySize)) e.companySize = 'Please select your company size.';
  if (v.jobTitle.trim().length < 2) e.jobTitle = 'Please enter your job title.';
  return e;
}

// Smooth-scrolls to the "More solutions" section lower on the page.
function exploreTools() {
  const el = document.getElementById('solutions');
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', '#solutions');
}

async function fetchToken() {
  const res = await fetch(`${API}/token`, { cache: 'no-store' });
  if (!res.ok) throw new Error('token');
  return (await res.json()).token;
}


export default function RegistrationForm() {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const [message, setMessage] = useState('');
  const [registeredName, setRegisteredName] = useState('');
  const [calendar, setCalendar] = useState(null); // Add-to-calendar links, returned by the API after registering
  const tokenRef = useRef(null);
  const honeypotRef = useRef(null);
  const successRef = useRef(null);
  const fieldRefs = useRef({});

  useEffect(() => {
    fetchToken().then((t) => { tokenRef.current = t; }).catch(() => {});
  }, []);

  useEffect(() => {
    if (status === 'success') successRef.current?.focus();
  }, [status]);

  const update = (name) => (e) => {
    const next = { ...values, [name]: e.target.value };
    setValues(next);
    if (touched[name]) setErrors((prev) => ({ ...prev, [name]: validate(next)[name] }));
  };

  const blur = (name) => () => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validate(values)[name] }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (status === 'submitting') return;
    const found = validate(values);
    setErrors(found);
    setTouched({ fullName: true, email: true, company: true, companySize: true, jobTitle: true });
    const firstBad = Object.keys(found)[0];
    if (firstBad) {
      fieldRefs.current[firstBad]?.focus();
      return;
    }

    setStatus('submitting');
    setMessage('');
    try {
      if (!tokenRef.current) tokenRef.current = await fetchToken();
      const send = () =>
        fetch(`${API}/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...values, formToken: tokenRef.current, website: honeypotRef.current?.value || '' }),
        });
      let res = await send();
      let data = await res.json().catch(() => ({}));
      if (res.status === 400 && data.code === 'token') {
        tokenRef.current = await fetchToken(); // page was open a long time: get a fresh token once
        await new Promise((r) => setTimeout(r, 3100));
        res = await send();
        data = await res.json().catch(() => ({}));
      }
      if (res.ok && data.ok) {
        setRegisteredName(values.fullName.trim().split(/\s+/)[0]);
        setCalendar(data.calendar || null);
        setStatus('success');
        setValues(EMPTY);
        setTouched({});
        tokenRef.current = null;
        fetchToken().then((t) => { tokenRef.current = t; }).catch(() => {});
        return;
      }
      if (data.errors) {
        setErrors(data.errors);
        fieldRefs.current[Object.keys(data.errors)[0]]?.focus();
        setStatus('idle');
        return;
      }
      setMessage(data.error || 'Something went wrong. Please try again.');
      setStatus('error');
    } catch {
      setMessage('We could not reach the server. Check your connection and try again.');
      setStatus('error');
    }
  };

  if (status === 'success') {
    return (
      <div ref={successRef} tabIndex={-1} role="status" aria-live="polite" className="rf-success">
        <div className="rf-success-icon"><CheckCircle size={32} aria-hidden="true" /></div>
        <h3>You're in{registeredName ? `, ${registeredName}` : ''}!</h3>
        <p>Your spot is saved. We've emailed your confirmation with the Zoom joining details.</p>
        {calendar && (
          <div className="rf-calendar">
            <span className="rf-calendar-label">Add to your calendar</span>
            <div className="rf-calendar-links">
              <a className="lp-btn lp-btn-ghost" href={calendar.google} target="_blank" rel="noopener noreferrer">
                <CalendarPlus size={17} aria-hidden="true" /> Google Calendar
              </a>
              <a className="lp-btn lp-btn-ghost" href={calendar.outlook} target="_blank" rel="noopener noreferrer">
                <CalendarPlus size={17} aria-hidden="true" /> Outlook
              </a>
            </div>
          </div>
        )}
        <div className="rf-success-actions">
          <button type="button" className="lp-btn" onClick={exploreTools}>
            Explore more tools <ArrowDown size={18} aria-hidden="true" />
          </button>
          <button type="button" className="lp-btn lp-btn-ghost" onClick={() => setStatus('idle')}>
            Register someone else
          </button>
        </div>
      </div>
    );
  }

  const field = (name, label, type = 'text', autoComplete) => {
    const id = `reg-${name}`;
    const err = touched[name] && errors[name];
    return (
      <div>
        <label htmlFor={id} className="rf-label">{label} <span aria-hidden="true">*</span></label>
        <input
          id={id}
          ref={(el) => { fieldRefs.current[name] = el; }}
          name={name}
          type={type}
          autoComplete={autoComplete}
          required
          aria-required="true"
          aria-invalid={err ? 'true' : 'false'}
          aria-describedby={err ? `${id}-error` : undefined}
          className={`rf-input${err ? ' is-invalid' : ''}`}
          value={values[name]}
          onChange={update(name)}
          onBlur={blur(name)}
          disabled={status === 'submitting'}
        />
        {err && <div id={`${id}-error`} className="rf-error">{err}</div>}
      </div>
    );
  };

  const submitting = status === 'submitting';

  return (
    <form onSubmit={submit} noValidate className="rf-form" aria-busy={submitting}>
      {field('fullName', 'Full name', 'text', 'name')}
      {field('email', 'Work email', 'email', 'email')}
      {field('company', 'Company', 'text', 'organization')}
      <div>
        <label htmlFor="reg-companySize" className="rf-label">Company size <span aria-hidden="true">*</span></label>
        <select
          id="reg-companySize"
          ref={(el) => { fieldRefs.current.companySize = el; }}
          name="companySize"
          required
          aria-required="true"
          aria-invalid={touched.companySize && errors.companySize ? 'true' : 'false'}
          aria-describedby={touched.companySize && errors.companySize ? 'reg-companySize-error' : undefined}
          className={`rf-input${touched.companySize && errors.companySize ? ' is-invalid' : ''}`}
          value={values.companySize}
          onChange={update('companySize')}
          onBlur={blur('companySize')}
          disabled={status === 'submitting'}
        >
          <option value="" disabled>Select company size</option>
          {COMPANY_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        {touched.companySize && errors.companySize && (
          <div id="reg-companySize-error" className="rf-error">{errors.companySize}</div>
        )}
      </div>
      {field('jobTitle', 'Job title', 'text', 'organization-title')}

      <fieldset className="rf-fieldset" disabled={submitting}>
        <legend className="rf-legend">Currently using NetSuite?</legend>
        <div className="rf-choices" role="radiogroup">
          {[['yes', 'Yes'], ['no', 'No']].map(([value, label]) => (
            <label key={value} className={`rf-choice${values.usingNetSuite === value ? ' is-selected' : ''}`}>
              <input
                type="radio"
                name="usingNetSuite"
                value={value}
                checked={values.usingNetSuite === value}
                onChange={update('usingNetSuite')}
              />
              {label}
            </label>
          ))}
        </div>
        {errors.usingNetSuite && <div className="rf-error">{errors.usingNetSuite}</div>}
      </fieldset>

      {/* Hidden from people; bots that fill it in are ignored. */}
      <div aria-hidden="true" className="rf-trap">
        <label htmlFor="reg-website">Website</label>
        <input id="reg-website" ref={honeypotRef} type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {status === 'error' && message && (
        <div role="alert" className="rf-alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '1px' }} aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}

      <button type="submit" disabled={submitting} className="lp-btn rf-submit">
        {submitting ? (<><Loader2 size={18} className="rf-spin" aria-hidden="true" /> Reserving…</>) : 'Reserve My Seat'}
      </button>

      <p className="lp-card-note">We'll email your confirmation and joining link to the address above.</p>
    </form>
  );
}
