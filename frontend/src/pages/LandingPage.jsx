import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  HiOutlineChartBar, HiOutlineAdjustments, HiOutlineBadgeCheck, HiOutlineMicrophone, HiOutlineTemplate, HiOutlineDownload,
  HiOutlineShare, HiOutlineChatAlt2, HiOutlineArchive, HiOutlineChevronDown,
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
        <circle cx="32" cy="32" r={r} fill="none" stroke="#e2e5ea" strokeWidth="6" />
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
      <div className="bg-white rounded-2xl shadow-xl shadow-surface-900/10 ring-1 ring-surface-200 p-5 sm:p-7 text-left">
        <p className="text-lg sm:text-xl font-bold text-surface-900 tracking-tight">Priya Sharma</p>
        <p className="text-[11px] text-surface-500">priya.s@college.edu · +91 98xxx xxx21 · github.com/priyas</p>
        <div className="mt-4 border-b border-surface-800 pb-0.5 text-[10px] font-bold tracking-[.15em] text-surface-800">EDUCATION</div>
        <div className="mt-1.5 flex justify-between text-[11px]">
          <span><b>B.Tech, Computer Science</b>, JNTU Hyderabad</span><span className="text-surface-500">2022–26</span>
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
      {/* Floating "Enhance" chip */}
      <motion.div
        className="absolute -top-4 right-4 sm:right-8 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface-900 text-white text-xs font-semibold shadow-md"
        animate={phase === 1 ? { scale: [1, 1.08, 1] } : { scale: 1 }}
        transition={{ repeat: phase === 1 ? Infinity : 0, duration: 0.8 }}
      >
        {phase === 2 ? 'Done' : phase === 1 ? 'Enhancing…' : 'Enhance'}
      </motion.div>
      {/* ATS card */}
      <div className="absolute -right-2 sm:-right-8 -bottom-6 bg-white rounded-2xl shadow-lg ring-1 ring-surface-200 p-3 flex items-center gap-3">
        <ScoreRing score={score} />
        <div className="pr-1">
          <p className="text-[11px] uppercase tracking-wide text-surface-500 font-semibold">ATS score</p>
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
  { icon: HiOutlinePencilAlt, title: 'Write it your way', desc: 'Type rough notes or just talk, the way you would explain it to a friend. You can also import an old PDF.' },
  { icon: HiOutlineBadgeCheck, title: 'We tidy up the wording', desc: 'Clear action verbs, real numbers, and the keywords campus recruiters look for. Nothing gets made up.' },
  { icon: HiOutlineDownload, title: 'Check the score, then download', desc: 'Watch your ATS score update as you edit, match it to a job post, and download a clean one page PDF.' },
];

const FEATURES = [
  { icon: HiOutlineChartBar, title: 'Live ATS score', desc: 'A score out of 100 with the exact fixes, plus a match percentage when you paste a job description.' },
  { icon: HiOutlineAdjustments, title: 'Enhance, never invent', desc: 'Rewrites your lines so they read stronger. It never adds anything you did not do.' },
  { icon: HiOutlineMicrophone, title: 'Voice input', desc: 'Tap the mic and talk. Works well with Indian English.' },
  { icon: HiOutlineArchive, title: 'Import your old resume', desc: 'Upload a PDF and we bring it into the editor for you to check.' },
  { icon: HiOutlineTemplate, title: 'Tailor per job', desc: 'Make a copy reworded for one company\'s job description in a single click.' },
  { icon: HiOutlineMail, title: 'Cover letters', desc: 'Drafted from your resume. Edit it, then download it as a PDF.' },
  { icon: HiOutlineChatAlt2, title: 'Interview prep', desc: 'Ten questions you are likely to face, built from your own projects, with hints.' },
  { icon: HiOutlineShare, title: 'Share link and WhatsApp', desc: 'A view only link you can switch off whenever you like.' },
];

const FAQ = [
  ['Is it free for students?', 'Yes. Building, Enhance, the ATS score and PDF downloads are all free.'],
  ['Will it add things I did not do?', 'No. It only rewords what you give it. It will not add skills, companies or numbers you did not mention, and tailoring always works on a separate copy.'],
  ['What if I have no internship?', 'Most freshers don\'t. We help you show hackathons, clubs, NSS or NCC, and coursework projects instead.'],
  ['Does it handle Indian formats?', 'Yes. CGPA or percentage, Class X and XII with board, branch, and an optional backlogs field, in every template.'],
  ['Will it pass ATS?', 'Every template uses real, selectable text in a layout parsers can follow. Your live score shows exactly what to fix.'],
];

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-surface-200">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="w-full flex items-center justify-between gap-4 py-4 text-left">
        <span className="font-semibold text-surface-900">{q}</span>
        <HiOutlineChevronDown className={`shrink-0 text-surface-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <p className="pb-5 -mt-1 text-base text-surface-600 leading-relaxed max-w-2xl">{a}</p>}
    </div>
  );
}

const fade = { initial: { opacity: 0, y: 16 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { duration: 0.45 } };

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-paper text-surface-900 overflow-x-hidden">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-white focus:px-3 focus:py-2 focus:rounded-lg">Skip to content</a>
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 bg-paper/95 border-b border-surface-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-surface-900 flex items-center justify-center"><span className="text-white font-bold text-sm">R</span></div>
            <span className="font-bold text-lg tracking-tight text-surface-900">Resume Builder</span>
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-surface-600">
            <a href="#how" className="hover:text-primary-600">How it works</a>
            <a href="#templates" className="hover:text-primary-600">Templates</a>
            <a href="#features" className="hover:text-primary-600">Features</a>
          </div>
          <div className="flex items-center gap-1 sm:gap-3">
            <Link to="/login" className="px-3 sm:px-4 py-2 text-sm font-medium text-surface-700 hover:text-primary-600">Log in</Link>
            <Link to="/signup" className="px-4 sm:px-5 py-2.5 text-sm font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors">
              Start free
            </Link>
          </div>
        </div>
      </nav>

      <main id="main">
        {/* Hero */}
        <section className="relative pt-32 sm:pt-40 pb-28 px-4 sm:px-6 border-b border-surface-200">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-14 lg:gap-10 items-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="text-center lg:text-left">
              <p className="text-sm font-semibold uppercase tracking-[.14em] text-primary-700 mb-5">
                For Indian campus placements
              </p>
              <h1 className="text-[2.5rem] sm:text-6xl lg:text-[4.25rem] text-surface-900 leading-[1.05]">
                Your placement resume,{' '}
                <span className="text-primary-600 italic">written with you.</span>
              </h1>
              <p className="mt-6 text-lg sm:text-xl text-surface-600 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Type or speak in your own words. We turn your notes into clear, honest resume lines, show you how an ATS reads them, and help you adjust for each job.
              </p>
              <div className="mt-9 flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                <Link to="/signup" className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-lg text-base text-white font-semibold bg-primary-600 hover:bg-primary-700 transition-colors">
                  Start my resume <HiOutlineArrowRight />
                </Link>
                <a href="#how" className="inline-flex items-center justify-center px-7 py-4 rounded-lg text-base font-semibold text-surface-900 bg-white ring-1 ring-surface-300 hover:bg-surface-100 transition-colors">
                  See how it works
                </a>
              </div>
              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 justify-center lg:justify-start text-sm text-surface-600">
                {['No credit card', 'Six templates built for ATS', 'One page PDF'].map((t) => (
                  <li key={t} className="flex items-center gap-1.5"><HiOutlineCheck className="text-emerald-600" /> {t}</li>
                ))}
              </ul>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.15 }} className="px-4 sm:px-8">
              <HeroMock />
            </motion.div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="py-24 sm:py-32 px-4 sm:px-6 scroll-mt-16">
          <div className="max-w-6xl mx-auto">
            <motion.div {...fade} className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-sm font-semibold uppercase tracking-[.14em] text-primary-700 mb-3">How it works</p>
              <h2 className="text-3xl sm:text-[2.75rem] leading-tight text-surface-900">Three steps. About ten minutes.</h2>
            </motion.div>
            <ol className="grid md:grid-cols-3 gap-5 sm:gap-6">
              {STEPS.map(({ icon: Icon, title, desc }, i) => (
                <motion.li key={title} {...fade} transition={{ duration: 0.45, delay: i * 0.08 }} className="relative rounded-xl border border-surface-200 p-7 bg-white">
                  <span className="absolute top-6 right-7 font-display text-5xl font-semibold text-surface-200 select-none" aria-hidden="true">{i + 1}</span>
                  <span className="w-11 h-11 rounded-lg bg-primary-50 text-primary-700 flex items-center justify-center text-xl mb-5"><Icon /></span>
                  <h3 className="text-lg font-semibold text-surface-900 mb-2">{title}</h3>
                  <p className="text-base text-surface-600 leading-relaxed">{desc}</p>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        {/* Templates */}
        <section id="templates" className="py-24 sm:py-32 px-4 sm:px-6 bg-white border-y border-surface-200 scroll-mt-16">
          <div className="max-w-6xl mx-auto">
            <motion.div {...fade} className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[.14em] text-primary-700 mb-3">Templates</p>
                <h2 className="text-3xl sm:text-[2.75rem] leading-tight text-surface-900">Six designs recruiters can read.</h2>
              </div>
              <p className="text-base text-surface-600 max-w-sm">Switch any time and your content stays put. Every template fits on one A4 page by itself.</p>
            </motion.div>
            <TemplateGallery />
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-24 sm:py-32 px-4 sm:px-6 scroll-mt-16">
          <div className="max-w-6xl mx-auto">
            <motion.div {...fade} className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-sm font-semibold uppercase tracking-[.14em] text-primary-700 mb-3">Features</p>
              <h2 className="text-3xl sm:text-[2.75rem] leading-tight text-surface-900">Everything you need for placement season.</h2>
            </motion.div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {FEATURES.map(({ icon: Icon, title, desc }, i) => (
                <motion.div key={title} {...fade} transition={{ duration: 0.4, delay: (i % 4) * 0.05 }}
                  className="rounded-xl border border-surface-200 bg-white p-6 hover:border-surface-300 transition-colors">
                  <span className="w-10 h-10 rounded-lg bg-primary-50 text-primary-700 flex items-center justify-center text-lg mb-4"><Icon /></span>
                  <h3 className="text-base font-semibold text-surface-900 mb-1.5">{title}</h3>
                  <p className="text-sm text-surface-600 leading-relaxed">{desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-24 sm:py-32 px-4 sm:px-6 scroll-mt-16">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl sm:text-[2.75rem] leading-tight text-surface-900 text-center mb-12">Common questions</h2>
            {FAQ.map(([q, a]) => <FaqItem key={q} q={q} a={a} />)}
          </div>
        </section>

        {/* CTA */}
        <section className="px-4 sm:px-6 pb-24">
          <div className="max-w-6xl mx-auto rounded-2xl bg-surface-900 px-6 py-12 sm:p-16 text-center text-white">
            <h2 className="text-3xl sm:text-[2.75rem] leading-tight">Get your resume ready before the next drive.</h2>
            <p className="mt-4 text-lg text-surface-300">A first version you can send takes about ten minutes.</p>
            <Link to="/signup" className="mt-8 inline-flex items-center gap-2 px-7 py-4 rounded-lg text-base font-semibold bg-white text-surface-900 hover:bg-primary-50 transition-colors">
              Start building <HiOutlineArrowRight />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-surface-200 py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-sm text-surface-500">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-surface-900 flex items-center justify-center"><span className="text-white font-bold text-xs">R</span></div>
            <span className="font-semibold text-surface-800">Resume Builder</span>
            <span className="hidden sm:inline">· Resumes for Indian campus placements</span>
          </div>
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2" aria-label="Footer">
            <a href="#how" className="hover:text-primary-600">How it works</a>
            <a href="#templates" className="hover:text-primary-600">Templates</a>
            <a href="#faq" className="hover:text-primary-600">FAQ</a>
            <Link to="/login" className="hover:text-primary-600">Log in</Link>
          </nav>
          <p>© {new Date().getFullYear()} Resume Builder</p>
        </div>
      </footer>
    </div>
  );
}
