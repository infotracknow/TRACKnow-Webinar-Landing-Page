import { useEffect, useRef, useState } from 'react';
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

// Same-origin API, relative to wherever the page is served (/procurementwebinar/).
const API = `${import.meta.env.BASE_URL}api`;

const EMPTY = { fullName: '', email: '', company: '', jobTitle: '', usingNetSuite: '' };
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

function validate(v) {
  const e = {};
  if (v.fullName.trim().length < 2) e.fullName = 'Please enter your full name.';
  if (!EMAIL_RE.test(v.email.trim())) e.email = 'Please enter a valid work email address.';
  if (v.company.trim().length < 2) e.company = 'Please enter your company.';
  if (v.jobTitle.trim().length < 2) e.jobTitle = 'Please enter your job title.';
  return e;
}

async function fetchToken() {
  const res = await fetch(`${API}/token`, { cache: 'no-store' });
  if (!res.ok) throw new Error('token');
  return (await res.json()).token;
}

const inputStyle = { padding: '10px 14px', fontSize: '0.9rem' };
const labelStyle = { display: 'block', fontSize: '0.85rem', marginBottom: '6px', fontWeight: 600, color: '#334155' };

export default function RegistrationForm() {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const [message, setMessage] = useState('');
  const [registeredName, setRegisteredName] = useState('');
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
    setTouched({ fullName: true, email: true, company: true, jobTitle: true });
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
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        aria-live="polite"
        className="registration-success"
        style={{ textAlign: 'center', padding: '32px 20px', border: '1px solid var(--border-solid)', borderRadius: '12px', background: '#ffffff', outline: 'none' }}
      >
        <div style={{ margin: '0 auto 20px', width: '72px', height: '72px', background: '#ecfdf5', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981', boxShadow: '0 0 0 8px #d1fae5' }}>
          <CheckCircle size={36} />
        </div>
        <h3 style={{ fontSize: '1.4rem', marginBottom: '10px', color: '#0f172a', fontFamily: 'var(--font-display)' }}>
          You're in{registeredName ? `, ${registeredName}` : ''}!
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '24px' }}>
          Your spot is saved. We've sent a confirmation to your inbox, and we'll email your joining link before the session.
        </p>
        <button type="button" className="btn btn-outline" style={{ width: '100%', padding: '12px' }} onClick={() => setStatus('idle')}>
          Register someone else
        </button>
      </div>
    );
  }

  const field = (name, label, type = 'text', autoComplete) => {
    const id = `reg-${name}`;
    const err = touched[name] && errors[name];
    return (
      <div>
        <label htmlFor={id} style={labelStyle}>{label} <span aria-hidden="true">*</span></label>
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
          className={`form-input${err ? ' form-input-error' : ''}`}
          style={inputStyle}
          value={values[name]}
          onChange={update(name)}
          onBlur={blur(name)}
          disabled={status === 'submitting'}
        />
        {err && (
          <div id={`${id}-error`} className="field-error">{err}</div>
        )}
      </div>
    );
  };

  const submitting = status === 'submitting';

  return (
    <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }} aria-busy={submitting}>
      {field('fullName', 'Full name', 'text', 'name')}
      {field('email', 'Work email', 'email', 'email')}
      {field('company', 'Company', 'text', 'organization')}
      {field('jobTitle', 'Job title', 'text', 'organization-title')}

      <fieldset style={{ border: 'none', padding: 0, margin: 0 }} disabled={submitting}>
        <legend style={labelStyle}>Currently using NetSuite?</legend>
        <div className="choice-row" role="radiogroup">
          {[['yes', 'Yes'], ['no', 'No']].map(([value, label]) => (
            <label key={value} className={`choice-pill${values.usingNetSuite === value ? ' is-selected' : ''}`}>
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
        {errors.usingNetSuite && <div className="field-error">{errors.usingNetSuite}</div>}
      </fieldset>

      {/* Hidden from people; bots that fill it in are ignored. */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: '1px', height: '1px', overflow: 'hidden' }}>
        <label htmlFor="reg-website">Website</label>
        <input id="reg-website" ref={honeypotRef} type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div style={{ flex: 1 }}></div>

      {status === 'error' && message && (
        <div role="alert" className="form-alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
          <span>{message}</span>
        </div>
      )}

      <div style={{ marginTop: '8px' }}>
        <button
          type="submit"
          disabled={submitting}
          className="btn btn-primary"
          style={{ padding: '16px', width: '100%', fontSize: '1rem', opacity: submitting ? 0.75 : 1, cursor: submitting ? 'progress' : 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
        >
          {submitting ? (<><Loader2 size={18} className="spin" /> Registering…</>) : 'Register Now'}
        </button>
      </div>

      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '4px', lineHeight: 1.5 }}>
        By registering, you confirm that you agree to the <a href="#" style={{ color: 'var(--accent-blue)' }}>Terms of Service</a> and <a href="#" style={{ color: 'var(--accent-blue)' }}>Privacy Statement</a>.
      </div>
    </form>
  );
}
