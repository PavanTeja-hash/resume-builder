import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  HiOutlineSparkles, HiOutlineChartBar, HiOutlineMicrophone, HiOutlineBriefcase, HiOutlineTemplate, HiOutlineDownload,
  HiOutlineShare, HiOutlineChatAlt2, HiOutlineUsers, HiOutlineArchive, HiOutlineColorSwatch, HiOutlineChevronDown,
  HiOutlineCheck, HiOutlineArrowRight, HiOutlinePencilAlt, HiOutlineMail,
} from 'react-icons/hi';
import A4Frame from '../components/builder/A4Frame';
import { Skeleton } from '../components/ui/Skeleton';
import { templateAPI } from '../services/api';

// ---------------------------------------------------------------------------
// Hero: a live resume mock that "writes itself" and an ATS score that climbs
// ---------------------------------------------------------------------------
const ROUGH = 'made a website for college fest, like 2000 people used it';
const POLISHED = 'Built the college fest website in React, serving 2,000+ visitors during the 3-day event';

function useTyping(text, { start = 0, speed = 28, enabled = true } = {}) {
  const [n, setN] = useState(enabled ? 0 : text.length);
  useEffect(() => {
    if (!enabled) return undefined;
    setN(0);
    let i = 0;
    let iv;
    const t = setTimeout(() => {
      iv = setInterval(() => { i += 1; setN(i); if (i >= text.length) clearInterval(iv); }, speed);
    }, start);
    return () => { clearTimeout(t); clearInterval(iv); };
  }, [text, start, speed, enabled]);
  return text.slice(0, n);
}

function ScoreRing({ score }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative w-16 h-16">
      <svg viewBox="0 0 64 64" className="w-16 h-16 -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={r} fill="none" stroke="#e2e8f0" strokeWidth="6" />
        <circle cx="32" cy="32" r={r} fill="none" stroke={score >= 85 ? '#10b981' : '#f59e0b'} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} style={{ transition: 'stroke-dashoffset .6s ease, stroke .6s' }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-surface-900">{score}</span>
    </div>
  );
}

function HeroMock() {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState(reduce ? 2 : 0); // 0 rough, 1 polishing, 2 polished
  const rough = useTyping(ROUGH, { start: 600, speed: 35, enabled: !reduce && phase === 0 });
  const polished = useTyping(POLISHED, { start: 0, speed: 18, enabled: !reduce && phase === 2 });
  const [score, setScore] = useState(reduce ? 91 : 64);

  useEffect(() => {
    if (reduce) return undefined;
    const timers = [
      setTimeout(() => setPhase(1), 600 + ROUGH.length * 35 + 500),
      setTimeout(() => setPhase(2), 600 + ROUGH.length * 35 + 1700),
      setTimeout(() => setScore(91), 600 + ROUGH.length * 35 + 1700 + POLISHED.length * 18),
    ];
    return () => timers.forEach(clearTimeout);
  }, [reduce]);

  return (
    <div className="relative w-full max-w-[440px] mx-auto" aria-label="Example: a rough note turned into a polished resume line" role="img">
      {/* Resume sheet */}
      <div className="bg-white rounded-2xl shadow-2xl shadow-primary-900/10 ring-1 ring-surface-200 p-5 sm:p-7 text-left">
        <p className="text-lg sm:text-xl font-bold text-surface-900 tracking-tight">Priya Sharma</p>
        <p className="text-[11px] text-surface-500">priya.s@college.edu · +91 98xxx xxx21 · github.com/priyas</p>
        <div className="mt-4 border-b border-surface-800 pb-0.5 text-[10px] font-bold tracking-[.15em] text-surface-800">EDUCATION</div>
        <div className="mt-1.5 flex justify-between text-[11px]">
          <span><b>B.Tech, Computer Science</b> — JNTU Hyderabad</span><span className="text-surface-500">2022–26</span>
        </div>
        <p className="text-[11px] text-surface-600">CGPA: 8.6 · Backlogs: 0 &nbsp;|&nbsp; Class XII (TSBIE): 94.2%</p>
        <div className="mt-4 border-b border-surface-800 pb-0.5 text-[10px] font-bold tracking-[.15em] text-surface-800">PROJECTS</div>
        <p className="mt-1.5 text-[11px] font-semibold text-surface-800">Fest Portal <span className="font-normal text-surface-500">| React, Node.js</span></p>
        <div className="mt-1 flex gap-1.5 text-[11px] min-h-[34px]">
          <span className="text-surface-400">•</span>
          {phase === 2 ? (
            <span className="text-surface-800">{polished}<span className="type-caret" /></span>
          ) : (
            <span className={`text-surface-400 italic ${phase === 1 ? 'animate-pulse' : ''}`}>{reduce ? ROUGH : rough}{phase === 0 && <span className="type-caret" />}</span>
          )}
        </div>
        <div className="mt-3 border-b border-surface-800 pb-0.5 text-[10px] font-bold tracking-[.15em] text-surface-800">SKILLS</div>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {['Java', 'React', 'SQL', 'Git', 'DSA'].map((s) => <span key={s} className="px-1.5 py-0.5 rounded bg-surface-100 text-[10px] text-surface-700">{s}</span>)}
        </div>
      </div>
      {/* Floating AI chip */}
      <motion.div
        className="absolute -top-4 right-4 sm:right-8 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-primary-500 to-accent-500 text-white text-xs font-semibold shadow-lg"
        animate={phase === 1 ? { scale: [1, 1.08, 1] } : { scale: 1 }}
        transition={{ repeat: phase === 1 ? Infinity : 0, duration: 0.8 }}
      >
        <HiOutlineSparkles /> {phase === 2 ? 'Polished' : phase === 1 ? 'Polishing…' : 'Polish with AI'}
      </motion.div>
      {/* ATS card */}
      <div className="absolute -right-2 sm:-right-8 -bottom-6 bg-white rounded-2xl shadow-xl ring-1 ring-surface-200 p-3 flex items-center gap-3">
        <ScoreRing score={score} />
        <div className="pr-1">
          <p className="text-[10px] uppercase tracking-wide text-surface-400 font-semibold">ATS score</p>
          <p className={`text-xs font-semibold ${score >= 85 ? 'text-emerald-600' : 'text-amber-600'}`}>{score >= 85 ? 'Excellent' : 'Needs work'}</p>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Template gallery: sample previews load only when scrolled into view
// ---------------------------------------------------------------------------
function TemplateCard({ t }) {
  const ref = useRef(null);
  const [html, setHtml] = useState('');
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        io.disconnect();
        templateAPI.sample(t.id).then((r) => setHtml(r.data.html)).catch(() => {});
      }
    }, { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, [t.id]);
  return (
    <figure ref={ref} className="shrink-0 w-[220px] sm:w-auto snap-start">
      <div className="aspect-[210/297] rounded-xl bg-white ring-1 ring-surface-200 shadow-sm overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all">
        {html ? <A4Frame html={html} title={`${t.name} template`} fit="contain" className="h-full w-full pointer-events-none" /> : <Skeleton className="h-full w-full rounded-none" />}
      </div>
      <figcaption className="mt-2 text-sm font-medium text-surface-800">{t.name}</figcaption>
      {t.description && <p className="text-xs text-surface-500 line-clamp-2">{t.description}</p>}
    </figure>
  );
}

function TemplateGallery() {
  const [templates, setTemplates] = useState(null);
  useEffect(() => { templateAPI.list().then((r) => setTemplates(r.data.templates || [])).catch(() => setTemplates([])); }, []);
  if (templates && !templates.length) return null;
  return (
    <div className="flex sm:grid sm:grid-cols-3 lg:grid-cols-6 gap-4 overflow-x-auto snap-x pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
      {(templates || Array.from({ length: 6 }, (_, i) => ({ id: `s${i}` }))).map((t) => (
        templates ? <TemplateCard key={t.id} t={t} /> : <Skeleton key={t.id} className="shrink-0 w-[220px] sm:w-auto aspect-[210/297]" />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
const STEPS = [
  { icon: HiOutlinePencilAlt, title: 'Tell us in your own words', desc: 'Type rough notes or just speak — in English, the way you would to a friend. Or import your old PDF.' },
  { icon: HiOutlineSparkles, title: 'AI makes it recruiter-ready', desc: 'Strong action verbs, real numbers, the keywords campus recruiters search for. It never invents skills.' },
  { icon: HiOutlineDownload, title: 'Check the score, download', desc: 'See your ATS score live, match it to a job, and download a clean one-page PDF.' },
];

const FEATURES = [
  { icon: HiOutlineChartBar, title: 'Live ATS score', desc: 'A 0–100 score with exact fixes — and a job-match % when you paste a JD.' },
  { icon: HiOutlineSparkles, title: 'AI polish, never invent', desc: 'Rewrites your lines with impact. Adds nothing you didn\'t do.' },
  { icon: HiOutlineMicrophone, title: 'Voice input', desc: 'Tap the mic and talk. Tuned for Indian English.' },
  { icon: HiOutlineBriefcase, title: 'Campus drives', desc: 'See open drives from your placement cell and apply in one tap.' },
  { icon: HiOutlineTemplate, title: 'Tailor per job', desc: 'One click makes a copy reworded for a specific company\'s JD.' },
  { icon: HiOutlineMail, title: 'Cover letters', desc: 'Drafted from your resume, editable, downloadable as PDF.' },
  { icon: HiOutlineChatAlt2, title: 'Interview prep', desc: '10 questions you\'ll likely face, from your own projects — with hints.' },
  { icon: HiOutlineShare, title: 'Share link + WhatsApp', desc: 'A read-only link you can switch off any time.' },
];

const TPO_POINTS = [
  { icon: HiOutlineUsers, title: 'See every student\'s readiness', desc: 'Completion %, ATS score, branch and target role — filter and export to CSV.' },
  { icon: HiOutlineBriefcase, title: 'Run drives without spreadsheets', desc: 'Post the JD and deadline. Students see their match and apply with one resume.' },
  { icon: HiOutlineArchive, title: 'All resumes in one ZIP', desc: 'Download every applicant\'s PDF plus a CSV summary, ready to forward to the company.' },
  { icon: HiOutlineColorSwatch, title: 'Your college\'s branding', desc: 'Add your logo and colour — students see it across the app.' },
];

const FAQ = [
  ['Is it free for students?', 'Yes. Building, AI polish, ATS score and PDF downloads are free.'],
  ['Will the AI make things up?', 'No. It only rewords what you tell it. It won\'t add skills, companies or numbers you didn\'t give, and tailoring always makes a separate copy.'],
  ['What if I have no internship?', 'Most freshers don\'t. We help you show hackathons, clubs, NSS/NCC and coursework projects instead.'],
  ['Does it handle Indian formats?', 'Yes — CGPA or percentage, Class X/XII with board, branch, and an optional backlogs field, in every template.'],
  ['Will it pass ATS?', 'Templates are single-column-friendly with real selectable text. Your live score shows exactly what to fix.'],
  ['How does a placement cell join?', 'Sign up as "Placement cell" with the invite code from your ResumeAI administrator. Students then pick your college when they sign up.'],
];

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-surface-200">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="w-full flex items-center justify-between gap-4 py-4 text-left">
        <span className="font-medium text-surface-900">{q}</span>
        <HiOutlineChevronDown className={`shrink-0 text-surface-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <p className="pb-4 -mt-1 text-sm text-surface-600 leading-relaxed">{a}</p>}
    </div>
  );
}

const fade = { initial: { opacity: 0, y: 16 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { duration: 0.45 } };

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-white focus:px-3 focus:py-2 focus:rounded-lg">Skip to content</a>
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 glass border-b border-primary-100/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary-500 flex items-center justify-center"><span className="text-white font-bold text-sm">R</span></div>
            <span className="font-bold text-lg text-surface-900">ResumeAI</span>
          </Link>
          <div className="hidden md:flex items-center gap-6 text-sm text-surface-600">
            <a href="#how" className="hover:text-primary-600">How it works</a>
            <a href="#templates" className="hover:text-primary-600">Templates</a>
            <a href="#features" className="hover:text-primary-600">Features</a>
            <a href="#placement" className="hover:text-primary-600">For colleges</a>
          </div>
          <div className="flex items-center gap-1 sm:gap-3">
            <Link to="/login" className="px-3 sm:px-4 py-2 text-sm font-medium text-surface-700 hover:text-primary-600">Log in</Link>
            <Link to="/signup" className="px-4 sm:px-5 py-2.5 text-sm font-medium text-white bg-primary-500 rounded-xl hover:bg-primary-600 shadow-lg shadow-primary-500/25">
              Start free
            </Link>
          </div>
        </div>
      </nav>

      <main id="main">
        {/* Hero */}
        <section className="relative pt-28 sm:pt-32 pb-24 px-4 sm:px-6 animated-gradient">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-14 lg:gap-10 items-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="text-center lg:text-left">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 ring-1 ring-primary-100 text-xs font-semibold text-primary-700 mb-5">
                <HiOutlineSparkles /> Built for Indian campus placements
              </span>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-surface-900 leading-[1.08]">
                Your placement resume,{' '}
                <span className="bg-gradient-to-r from-primary-600 to-accent-500 bg-clip-text text-transparent">written with you.</span>
              </h1>
              <p className="mt-5 text-base sm:text-lg text-surface-600 max-w-xl mx-auto lg:mx-0">
                Type or speak in your own words. AI turns it into strong, honest resume lines, scores it like an ATS, and tailors it for every drive.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                <Link to="/signup" className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-white font-semibold bg-primary-500 hover:bg-primary-600 shadow-xl shadow-primary-500/30">
                  Build my resume — free <HiOutlineArrowRight />
                </Link>
                <a href="#placement" className="inline-flex items-center justify-center px-7 py-3.5 rounded-xl font-semibold text-surface-800 bg-white ring-1 ring-surface-200 hover:bg-surface-50">
                  For placement cells
                </a>
              </div>
              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 justify-center lg:justify-start text-sm text-surface-600">
                {['No credit card', '6 ATS-friendly templates', 'One-page PDF'].map((t) => (
                  <li key={t} className="flex items-center gap-1.5"><HiOutlineCheck className="text-emerald-500" /> {t}</li>
                ))}
              </ul>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.15 }} className="px-4 sm:px-8">
              <HeroMock />
            </motion.div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="py-20 sm:py-24 px-4 sm:px-6 scroll-mt-16">
          <div className="max-w-6xl mx-auto">
            <motion.div {...fade} className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-sm font-semibold text-primary-600 mb-2">How it works</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-surface-900">Three steps. About ten minutes.</h2>
            </motion.div>
            <ol className="grid md:grid-cols-3 gap-6">
              {STEPS.map(({ icon: Icon, title, desc }, i) => (
                <motion.li key={title} {...fade} transition={{ duration: 0.45, delay: i * 0.08 }} className="relative rounded-2xl border border-surface-200 p-6 bg-white">
                  <span className="absolute top-5 right-6 text-5xl font-black text-surface-100 select-none" aria-hidden="true">{i + 1}</span>
                  <span className="w-11 h-11 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center text-xl mb-4"><Icon /></span>
                  <h3 className="font-semibold text-surface-900 mb-1.5">{title}</h3>
                  <p className="text-sm text-surface-600 leading-relaxed">{desc}</p>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        {/* Templates */}
        <section id="templates" className="py-20 sm:py-24 px-4 sm:px-6 bg-surface-50 scroll-mt-16">
          <div className="max-w-6xl mx-auto">
            <motion.div {...fade} className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-sm font-semibold text-primary-600 mb-2">Templates</p>
                <h2 className="text-3xl sm:text-4xl font-bold text-surface-900">Six designs recruiters can read.</h2>
              </div>
              <p className="text-sm text-surface-600 max-w-sm">Switch any time — your content stays. Every template fits one A4 page automatically.</p>
            </motion.div>
            <TemplateGallery />
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-20 sm:py-24 px-4 sm:px-6 scroll-mt-16">
          <div className="max-w-6xl mx-auto">
            <motion.div {...fade} className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-sm font-semibold text-primary-600 mb-2">Features</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-surface-900">Everything between “blank page” and “offer letter”.</h2>
            </motion.div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {FEATURES.map(({ icon: Icon, title, desc }, i) => (
                <motion.div key={title} {...fade} transition={{ duration: 0.4, delay: (i % 4) * 0.05 }}
                  className="group rounded-2xl border border-surface-200 p-5 hover:border-primary-200 hover:shadow-lg hover:shadow-primary-500/5 transition-all">
                  <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 text-white flex items-center justify-center text-lg mb-3 group-hover:scale-110 transition-transform"><Icon /></span>
                  <h3 className="font-semibold text-surface-900 mb-1">{title}</h3>
                  <p className="text-sm text-surface-600 leading-relaxed">{desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* For placement cells */}
        <section id="placement" className="py-20 sm:py-24 px-4 sm:px-6 bg-surface-900 text-white scroll-mt-16">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-[1fr_1.2fr] gap-12 items-center">
            <motion.div {...fade}>
              <p className="text-sm font-semibold text-accent-400 mb-2">For placement cells (TPOs)</p>
              <h2 className="text-3xl sm:text-4xl font-bold">Know who's ready before the company arrives.</h2>
              <p className="mt-4 text-surface-300 leading-relaxed">
                One dashboard for your whole batch: resume readiness, drives, applications and every PDF — branded with your college's logo.
              </p>
              <Link to="/signup" className="mt-8 inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold bg-white text-surface-900 hover:bg-surface-100">
                Set up your college <HiOutlineArrowRight />
              </Link>
            </motion.div>
            <div className="grid sm:grid-cols-2 gap-4">
              {TPO_POINTS.map(({ icon: Icon, title, desc }, i) => (
                <motion.div key={title} {...fade} transition={{ duration: 0.4, delay: i * 0.06 }} className="rounded-2xl bg-white/5 ring-1 ring-white/10 p-5">
                  <Icon className="text-2xl text-accent-400 mb-3" />
                  <h3 className="font-semibold mb-1">{title}</h3>
                  <p className="text-sm text-surface-300 leading-relaxed">{desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-20 sm:py-24 px-4 sm:px-6 scroll-mt-16">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-bold text-surface-900 text-center mb-10">Questions, answered</h2>
            {FAQ.map(([q, a]) => <FaqItem key={q} q={q} a={a} />)}
          </div>
        </section>

        {/* CTA */}
        <section className="px-4 sm:px-6 pb-20">
          <div className="max-w-6xl mx-auto rounded-3xl bg-gradient-to-br from-primary-600 to-accent-500 p-8 sm:p-12 text-center text-white">
            <h2 className="text-2xl sm:text-4xl font-bold">Placement season waits for no one.</h2>
            <p className="mt-3 text-white/85">Get a resume you're proud of before your next drive.</p>
            <Link to="/signup" className="mt-7 inline-flex items-center gap-2 px-7 py-3.5 rounded-xl font-semibold bg-white text-primary-700 hover:bg-primary-50">
              Start building — free <HiOutlineArrowRight />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-surface-200 py-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-sm text-surface-500">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary-500 flex items-center justify-center"><span className="text-white font-bold text-xs">R</span></div>
            <span className="font-semibold text-surface-800">ResumeAI</span>
            <span className="hidden sm:inline">· Resumes for Indian campus placements</span>
          </div>
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2" aria-label="Footer">
            <a href="#how" className="hover:text-primary-600">How it works</a>
            <a href="#templates" className="hover:text-primary-600">Templates</a>
            <a href="#placement" className="hover:text-primary-600">For colleges</a>
            <a href="#faq" className="hover:text-primary-600">FAQ</a>
            <Link to="/login" className="hover:text-primary-600">Log in</Link>
          </nav>
          <p>© {new Date().getFullYear()} ResumeAI</p>
        </div>
      </footer>
    </div>
  );
}
