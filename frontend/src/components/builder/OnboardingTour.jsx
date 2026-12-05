import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// First-visit tour of the builder: a few tooltips pointing at [data-tour="…"]
// elements. Dismissible; remembered in localStorage.
const STORAGE_KEY = 'tour:builder:v1';

const STEPS = [
  { target: 'steps', title: 'Fill it in, one step at a time', body: 'Move through the sections here — you can jump to any step whenever you like.' },
  { target: 'form', title: 'AI helps as you write', body: 'Type rough notes or tap Speak, then "Polish with AI" turns them into strong resume lines.' },
  { target: 'preview', title: 'Live preview + ATS score', body: 'See your one-page resume update as you type, and check your ATS score and job match.' },
  { target: 'save', title: 'Saved automatically', body: 'Drafts save as you go. Download the PDF from the preview when you are ready.' },
];

export function tourSeen() {
  try { return localStorage.getItem(STORAGE_KEY) === 'done'; } catch { return true; }
}

export default function OnboardingTour({ enabled = true }) {
  const [open, setOpen] = useState(() => enabled && !tourSeen());
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);
  // Targets on screen right now (e.g. the preview is hidden on phones). Found
  // after the builder has rendered: the DOM isn't there yet during our render.
  const [targets, setTargets] = useState([]);

  const visibleSteps = STEPS.filter((s) => targets.includes(s.target));
  const step = visibleSteps[Math.min(i, visibleSteps.length - 1)];

  const finish = useCallback(() => {
    try { localStorage.setItem(STORAGE_KEY, 'done'); } catch { /* storage unavailable */ }
    setOpen(false);
  }, []);

  const measure = useCallback(() => {
    const found = STEPS.map((s) => s.target).filter((t) => document.querySelector(`[data-tour="${t}"]`));
    setTargets((prev) => (prev.join() === found.join() ? prev : found));
    if (!step) return;
    const el = document.querySelector(`[data-tour="${step.target}"]`);
    if (!el) { setRect(null); return; }
    const r = el.getBoundingClientRect();
    setRect((prev) => (prev && prev.top === r.top && prev.left === r.left && prev.width === r.width && prev.height === r.height
      ? prev : { top: r.top, left: r.left, width: r.width, height: r.height }));
  }, [step]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    const t = setInterval(measure, 500); // panels animate in
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      clearInterval(t);
    };
  }, [open, measure]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') finish(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, finish]);

  if (!open || !step || !rect) return null;

  const last = i >= visibleSteps.length - 1;
  const W = Math.min(320, window.innerWidth - 24);
  // Below the target if there's room, otherwise above; clamp to the viewport
  const below = rect.top + rect.height + 180 < window.innerHeight;
  const top = below ? Math.min(rect.top + rect.height + 12, window.innerHeight - 200) : Math.max(12, rect.top - 172);
  const left = Math.max(12, Math.min(rect.left + rect.width / 2 - W / 2, window.innerWidth - W - 12));

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[70] pointer-events-none" aria-live="polite">
        {/* Spotlight ring around the target */}
        <motion.div
          className="absolute rounded-xl ring-4 ring-primary-400/70 shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]"
          animate={{ top: rect.top - 4, left: rect.left - 4, width: rect.width + 8, height: Math.min(rect.height + 8, window.innerHeight - rect.top) }}
          transition={{ type: 'spring', damping: 28, stiffness: 260 }}
        />
        <motion.div
          key={step.target}
          role="dialog"
          aria-label={`Tour step ${i + 1} of ${visibleSteps.length}: ${step.title}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute pointer-events-auto bg-white rounded-2xl shadow-2xl p-4 border border-surface-200"
          style={{ top, left, width: W }}
        >
          <p className="text-[11px] font-semibold text-primary-600 mb-1">Quick tour · {i + 1} of {visibleSteps.length}</p>
          <p className="font-semibold text-surface-900 text-sm">{step.title}</p>
          <p className="text-sm text-surface-600 mt-1">{step.body}</p>
          <div className="flex items-center justify-between mt-3">
            <button type="button" onClick={finish} className="text-xs font-medium text-surface-500 hover:text-surface-700 px-1 py-1">Skip tour</button>
            <div className="flex gap-2">
              {i > 0 && (
                <button type="button" onClick={() => setI(i - 1)} className="px-3 py-1.5 rounded-lg text-xs font-medium text-surface-600 hover:bg-surface-100">Back</button>
              )}
              <button
                type="button"
                autoFocus
                onClick={() => (last ? finish() : setI(i + 1))}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary-500 text-white hover:bg-primary-600"
              >
                {last ? 'Got it' : 'Next'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
