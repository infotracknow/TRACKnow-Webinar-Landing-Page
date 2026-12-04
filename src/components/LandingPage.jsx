import { useEffect, useState } from 'react';
import {
  ArrowRight, Briefcase, CalendarDays, ChartColumn, ClipboardCheck, Clock, Cpu, Factory,
  ArrowDown, ArrowLeftRight, CalendarClock, Check, ClipboardList, Layers, MessageCircle, Plug, Scale, Server,
  ShieldCheck, Sparkles, Users, Workflow,
} from 'lucide-react';
import logoImg from '../assets/logo.png';
import rameshImg from '../assets/RameshHeadshot.jpg';
import lukeImg from '../assets/LukeHeadshot.jpg';
import dineshImg from '../assets/DineshHeadshot.jpg';
import tejaImg from '../assets/TejaHeadshot.jpg';
import RegistrationForm from './RegistrationForm';
import './landing.css';

const EVENT = {
  title: 'Claude vs. ChatGPT for Your ERP:',
  titleAccent: 'Which Delivers Business Value?',
  subtitle: 'Explore procurement automation and scheduled reporting with TRACKnow PR.',
  startsAt: new Date('2026-12-18T11:00:00-08:00'),
};

const LEARN = [
  {
    icon: Scale,
    title: 'Claude vs. ChatGPT in Real ERP Workflows',
    body: 'Practical comparison of reasoning, accuracy, and enterprise readiness for finance & procurement teams.',
  },
  {
    icon: Workflow,
    title: 'Procurement Automation in Action',
    body: 'How AI streamlines purchase requisitions, approvals, and vendor workflows inside TRACKnow PR.',
  },
  {
    icon: ChartColumn,
    title: 'Scheduled Reporting & Insights',
    body: 'Turning raw ERP/procurement data into automated, decision-ready executive reports.',
  },
  {
    icon: ShieldCheck,
    title: 'Security, Governance & ROI',
    body: 'Evaluating business value without compromising ERP data controls.',
  },
];

const PR_HIGHLIGHTS = [
  {
    icon: ClipboardList,
    title: 'Streamlined Purchase Requisitions',
    body: 'Intuitive portal for fast PR creation and multi-level approval routing.',
  },
  {
    icon: Sparkles,
    title: 'AI-Powered Procurement Automation',
    body: 'Eliminate manual bottlenecks with intelligent workflows.',
  },
  {
    icon: CalendarClock,
    title: 'Automated Scheduled Reporting',
    body: 'Deliver clean, decision-ready spend and requisition reports on autopilot.',
  },
  {
    icon: Plug,
    title: 'Seamless NetSuite Integration',
    body: 'Native sync with your ERP without adding unnecessary user license overhead.',
  },
];

const AGENDA = [
  { time: '00–10 min', title: 'AI in Modern ERP', detail: 'Hype vs. Measurable Business Value' },
  { time: '10–25 min', title: 'Head-to-Head', detail: 'Claude vs. ChatGPT on Real Procurement & Reporting Use Cases' },
  { time: '25–35 min', title: 'Live Walkthrough', detail: 'Procurement Automation & Scheduled Reporting with TRACKnow PR' },
  { time: '35–45 min', title: 'Interactive Q&A & Implementation Roadmap', detail: '' },
];

const PANELISTS = [
  {
    name: 'Ramesh Oruganti',
    role: 'Founder & CEO, TRACKnow',
    img: rameshImg,
  },
  { name: 'Dinesh', role: 'Product Manager', img: dineshImg },
  { name: 'Teja', role: 'Lead Developer', img: tejaImg },
  {
    name: 'Luke Lowrey',
    role: 'Panelist',
    img: lukeImg,
  },
];

const AUDIENCE = [
  { icon: Briefcase, label: 'Finance & Procurement Leaders' },
  { icon: Server, label: 'ERP / NetSuite Administrators' },
  { icon: Cpu, label: 'IT & Digital Transformation Heads' },
  { icon: Users, label: 'Operations Directors' },
];

// Only products and services that are published on tracknow.ai or techmantranow.com.
const MORE = [
  {
    icon: Factory,
    badge: 'Manufacturing',
    name: 'TRACKnow MES',
    body: 'Operation-level execution tracking with real-time production visibility.',
    href: 'https://www.tracknow.ai/',
  },
  {
    icon: ClipboardCheck,
    badge: 'Quality Management',
    name: 'TRACKnow QMS',
    body: 'Embed quality into operations with CAPA workflows, revision control, and traceability.',
    href: 'https://www.tracknow.ai/',
  },
  {
    icon: ArrowLeftRight,
    badge: 'Material Transfer',
    name: 'TRACKnow SMTR',
    body: 'Controlled material transfers with full history and chain-of-custody enforcement.',
    href: 'https://www.tracknow.ai/',
  },
  {
    icon: Layers,
    badge: 'TechMantra Now',
    name: 'NetSuite & Salesforce Services',
    body: 'Architecture, implementation, optimization, and support for your ERP and CRM.',
    href: 'https://techmantranow.com',
  },
];

function timeLeft() {
  const diff = +EVENT.startsAt - Date.now();
  if (diff <= 0) return null;
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    minutes: Math.floor((diff / 60000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

const pad = (n) => String(n).padStart(2, '0');

function scrollToForm() {
  const card = document.getElementById('register');
  if (!card) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  setTimeout(() => card.querySelector('input')?.focus({ preventScroll: true }), reduce ? 0 : 500);
}

// Smooth-scroll to a section even when the URL hash already points at it.
function goTo(id) {
  return (event) => {
    const el = document.getElementById(id);
    if (!el) return;
    event.preventDefault();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', `#${id}`);
  };
}

function Countdown() {
  const [left, setLeft] = useState(timeLeft);
  useEffect(() => {
    const id = setInterval(() => setLeft(timeLeft()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!left) return <p className="lp-started">The session has started.</p>;
  const cells = [['Days', left.days], ['Hrs', left.hours], ['Min', left.minutes], ['Sec', left.seconds]];
  return (
    <>
      <div className="lp-countdown-label" id="countdown-label">Starts in</div>
      <ul className="lp-countdown" aria-labelledby="countdown-label">
        {cells.map(([label, value]) => (
          <li key={label}>
            <strong>{pad(value)}</strong>
            <span>{label}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function LandingPage() {
  return (
    <div className="lp">
      <a className="lp-skip" href="#register">Skip to registration</a>

      <header className="lp-header">
        <div className="lp-wrap">
          <img className="lp-logo" src={logoImg} alt="TRACKnow" />
          <div className="lp-header-right">
            <a className="lp-nav-link" href="#solutions" onClick={goTo('solutions')}>Solutions</a>
            <span className="lp-date-badge"><CalendarDays size={16} aria-hidden="true" /> Dec 18 • 11 AM PST</span>
            <button type="button" className="lp-btn lp-btn-sm" onClick={scrollToForm}>Reserve Your Seat</button>
          </div>
        </div>
      </header>

      <main>
        <section className="lp-hero" aria-labelledby="hero-title">
          <div className="lp-wrap">
            <div>
              <div className="lp-live-pill"><span className="lp-live-dot" aria-hidden="true" /> Live Webinar</div>
              <h1 id="hero-title">{EVENT.title} <span>{EVENT.titleAccent}</span></h1>
              <p className="lp-subtitle">{EVENT.subtitle}</p>
              <ul className="lp-meta">
                <li><CalendarDays size={17} aria-hidden="true" /> December 18, 2026</li>
                <li><Clock size={17} aria-hidden="true" /> 11:00 AM PST</li>
                <li><MessageCircle size={17} aria-hidden="true" /> Live Q&amp;A</li>
              </ul>
              <Countdown />
              <a className="lp-suite-strip" href="#solutions" onClick={goTo('solutions')}>
                <span className="lp-suite-text">Part of the TRACKnow Suite: <strong>PR • MES • QMS • SMTR</strong></span>
                <span className="lp-suite-link">Explore all tools <ArrowDown size={14} aria-hidden="true" /></span>
              </a>
            </div>

            <div className="lp-card" id="register">
              <h2>Reserve your seat</h2>
              <p className="lp-card-sub">Live Executive Session • 45 Mins + Q&amp;A</p>
              <RegistrationForm />
            </div>
          </div>
        </section>

        <section className="lp-section lp-section-paper" aria-labelledby="learn-title">
          <div className="lp-wrap">
            <div className="lp-section-head">
              <p className="lp-eyebrow">What you will learn</p>
              <h2 id="learn-title">Four practical takeaways for your ERP and procurement teams</h2>
            </div>
            <div className="lp-grid-4">
              {LEARN.map(({ icon: Icon, title, body }) => (
                <article className="lp-learn-card" key={title}>
                  <div className="lp-icon"><Icon size={22} aria-hidden="true" /></div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-section lp-section-tint" aria-labelledby="glimpse-title">
          <div className="lp-wrap">
            <div className="lp-section-head">
              <p className="lp-eyebrow">TRACKnow PR spotlight</p>
              <h2 id="glimpse-title">A Glimpse Inside TRACKnow PR</h2>
              <p className="lp-section-sub">See how modern NetSuite teams automate purchase requisitions and scheduled reporting—live on Dec 18.</p>
            </div>
            <div className="lp-glimpse">
              <ul className="lp-highlights">
                {PR_HIGHLIGHTS.map(({ icon: Icon, title, body }) => (
                  <li key={title}>
                    <span className="lp-icon lp-icon-sm"><Icon size={20} aria-hidden="true" /></span>
                    <div>
                      <h3>{title}</h3>
                      <p>{body}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <figure className="lp-preview" aria-label="Illustrative preview of TRACKnow PR">
                <div className="lp-preview-bar" aria-hidden="true">
                  <span /><span /><span />
                  <strong>TRACKnow PR</strong>
                </div>
                <div className="lp-preview-body">
                  <div className="lp-pv-card">
                    <div className="lp-pv-row">
                      <div>
                        <div className="lp-pv-kicker">Purchase requisition</div>
                        <div className="lp-pv-title">PR #1042</div>
                      </div>
                      <span className="lp-pv-chip lp-pv-chip-ok"><Check size={14} aria-hidden="true" /> Approved &amp; Synced to NetSuite</span>
                    </div>
                    <ol className="lp-pv-steps">
                      {['Requester', 'Manager', 'Finance'].map((step) => (
                        <li key={step}><span className="lp-pv-dot"><Check size={12} aria-hidden="true" /></span>{step}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="lp-pv-card">
                    <div className="lp-pv-row">
                      <div>
                        <div className="lp-pv-kicker">Scheduled report</div>
                        <div className="lp-pv-title">Weekly Spend Report</div>
                      </div>
                      <span className="lp-pv-chip"><CalendarClock size={14} aria-hidden="true" /> Scheduled for Mon 8:00 AM</span>
                    </div>
                    <svg className="lp-pv-chart" viewBox="0 0 240 56" role="presentation" aria-hidden="true" preserveAspectRatio="none">
                      <rect x="0" y="30" width="26" height="26" />
                      <rect x="34" y="18" width="26" height="38" />
                      <rect x="68" y="26" width="26" height="30" />
                      <rect x="102" y="8" width="26" height="48" />
                      <rect x="136" y="20" width="26" height="36" />
                      <rect x="170" y="12" width="26" height="44" />
                      <rect x="204" y="24" width="26" height="32" />
                    </svg>
                  </div>
                </div>
                <figcaption>
                  <span className="lp-pv-note">Illustrative preview</span>
                  <button type="button" className="lp-link-btn" onClick={scrollToForm}>See it live in the webinar <ArrowRight size={16} aria-hidden="true" /></button>
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        <section className="lp-section" aria-labelledby="agenda-title">
          <div className="lp-wrap">
            <div className="lp-section-head">
              <p className="lp-eyebrow">Session agenda</p>
              <h2 id="agenda-title">45 minutes, from measurable value to a working roadmap</h2>
            </div>
            <ol className="lp-timeline">
              {AGENDA.map((step) => (
                <li className="lp-step" key={step.time}>
                  <div className="lp-step-time">{step.time}</div>
                  <div>
                    <h3>{step.title}</h3>
                    {step.detail && <p>{step.detail}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="lp-section lp-section-tint" aria-labelledby="panel-title">
          <div className="lp-wrap">
            <div className="lp-section-head">
              <p className="lp-eyebrow">Your panelists</p>
              <h2 id="panel-title">Meet the experts leading the session</h2>
            </div>
            <ul className="lp-panel">
              {PANELISTS.map(({ name, role, img }) => (
                <li className="lp-panelist" key={name}>
                  <div className="lp-panelist-photo">
                    <img src={img} alt={`Headshot of ${name}`} width="400" height="400" loading="lazy" decoding="async" />
                  </div>
                  <div className="lp-panelist-body">
                    <h3>{name}</h3>
                    <p>{role}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="lp-section lp-section-paper" aria-labelledby="audience-title">
          <div className="lp-wrap">
            <div className="lp-section-head">
              <p className="lp-eyebrow">Who should attend</p>
              <h2 id="audience-title">Built for the people who run and fund ERP decisions</h2>
            </div>
            <ul className="lp-audience">
              {AUDIENCE.map(({ icon: Icon, label }) => (
                <li key={label}><Icon size={22} aria-hidden="true" /> {label}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="lp-section lp-section-compact" id="solutions" aria-labelledby="more-title">
          <div className="lp-wrap">
            <div className="lp-section-head">
              <p className="lp-eyebrow">Explore our other solutions</p>
              <h2 id="more-title">More solutions from TechMantra Now &amp; TRACKnow</h2>
            </div>
            <div className="lp-grid-4">
              {MORE.map(({ icon: Icon, badge, name, body, href }) => (
                <a className="lp-solution" href={href} target="_blank" rel="noopener noreferrer" key={name}>
                  <span className="lp-solution-top">
                    <span className="lp-icon lp-icon-sm"><Icon size={20} aria-hidden="true" /></span>
                    <span className="lp-badge">{badge}</span>
                  </span>
                  <h3>{name}</h3>
                  <p>{body}</p>
                  <span className="lp-solution-link">Learn more <ArrowRight size={16} aria-hidden="true" /><span className="lp-sr"> about {name} (opens in a new tab)</span></span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-cta" aria-labelledby="cta-title">
          <div className="lp-wrap">
            <div>
              <h2 id="cta-title">See which AI delivers real value for your ERP.</h2>
              <p>Live Executive Session • December 18, 2026 • 11:00 AM PST</p>
            </div>
            <button type="button" className="lp-btn lp-btn-light" onClick={scrollToForm}>
              Save Your Spot for Dec 18 <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-wrap">
          <div className="lp-footer-brand">
            <img src={logoImg} alt="TRACKnow" />
            <p>TRACKnow · TechMantra Now</p>
          </div>
          <p>
            &copy; {new Date().getFullYear()} TRACKnow. All rights reserved.{' '}
            <a href="https://techmantranow.com" target="_blank" rel="noopener noreferrer">techmantranow.com</a>
          </p>
        </div>
      </footer>
    </div>
  );
}
