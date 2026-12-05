import { useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { HiOutlineSparkles, HiOutlineLightningBolt, HiOutlineCheckCircle, HiOutlineInformationCircle } from 'react-icons/hi';
import useResumeStore from '../../store/resumeStore';
import Spinner from '../ui/Spinner';

const MIN_CHARS = 20;

// What to cover. Each item ticks itself off when the notes seem to mention it,
// and its starter can be tapped in as a fill-in-the-blank sentence.
const CHECKLIST = [
  { key: 'about', label: 'Year, branch & college', test: /\b(year|student|semester|b\.?tech|b\.?e\b|b\.?sc|bca|mca|cse|ece|college|university|graduat)/i, starter: "I'm a ___-year ___ student at ___." },
  { key: 'work', label: 'Internship or job (where, role, dates, what you did)', test: /\b(intern|worked|job|part[- ]time|freelanc|company)/i, starter: 'I interned at ___ as a ___ from ___ to ___, where I ___.' },
  { key: 'project', label: 'A project (what it does, tech used, result)', test: /\b(project|built|made|developed|created|app|website)/i, starter: 'I built ___ using ___. It ___ and ___ people used it.' },
  { key: 'award', label: 'Awards, hackathons, ranks or certifications', test: /\b(won|winner|prize|rank|award|hackathon|certif|course|nptel|coursera|topper)/i, starter: 'I won ___ at ___. I completed the ___ certification from ___.' },
  { key: 'skills', label: 'Skills & tools you actually use', test: /\b(know|skills?|python|java|sql|react|excel|javascript|figma|tools?)\b/i, starter: 'I know ___, ___ and ___.' },
];

export default function FreeTextInput() {
  const freeText = useResumeStore((s) => s.currentResume?.freeText || '');
  const updateField = useResumeStore((s) => s.updateField);
  const generateAIContent = useResumeStore((s) => s.generateAIContent);
  const loading = useResumeStore((s) => s.aiLoading);
  const [result, setResult] = useState(null);
  const covered = CHECKLIST.filter((c) => c.test.test(freeText)).length;

  const addStarter = (starter) => {
    const base = freeText.replace(/\s+$/, '');
    updateField('freeText', base ? `${base}\n${starter}` : starter);
    document.getElementById('free-text')?.focus();
  };

  const handleGenerate = async () => {
    if (freeText.trim().length < MIN_CHARS) {
      toast.error(`Please write at least ${MIN_CHARS} characters for AI to work with`);
      return;
    }
    try {
      const out = await generateAIContent(freeText);
      if (!out) return;
      setResult(out);
      if (out.changes.length) {
        toast.success(`Updated: ${out.changes.map((c) => c.split(' (')[0]).join(', ')}`, { duration: 5000 });
      } else if (out.alternativeSummary) {
        toast('Nothing new to add — but AI wrote an alternative summary you can use below.', { duration: 5000 });
      } else {
        toast('No changes — your resume already includes everything in your notes.', { duration: 5000 });
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'AI generation failed. Try again.');
    }
  };

  const useAltSummary = () => {
    updateField('summary', result.alternativeSummary);
    setResult((r) => ({ ...r, alternativeSummary: null, changes: [...r.changes, 'Summary (replaced with AI version)'] }));
    toast.success('Summary replaced');
  };

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="free-text" className="block text-sm font-semibold text-surface-700 mb-1">
          <HiOutlineLightningBolt className="inline mr-1.5 text-amber-500" />
          Tell AI about yourself
        </label>
        <p className="text-xs text-surface-500 mb-3">
          Skipped a section, or not sure how to word things? Write about yourself the way you'd tell a friend — short, simple sentences are perfect.
          AI turns them into resume points and <strong>adds</strong> them to the right sections. It never deletes what you already wrote.
        </p>

        <div className="rounded-xl border border-surface-200 bg-surface-50 p-3 mb-3">
          <p className="text-xs font-semibold text-surface-600 mb-2">
            Try to cover these{' '}
            <span className="font-normal text-surface-400">({covered}/{CHECKLIST.length} mentioned) — tap + to add a sentence you can fill in</span>
          </p>
          <ul className="space-y-1.5">
            {CHECKLIST.map((c) => {
              const done = c.test.test(freeText);
              return (
                <li key={c.key} className="flex items-center justify-between gap-2 text-xs">
                  <span className={`flex items-center gap-1.5 ${done ? 'text-green-700' : 'text-surface-600'}`}>
                    <HiOutlineCheckCircle className={`shrink-0 ${done ? 'text-green-500' : 'text-surface-300'}`} aria-hidden="true" />
                    {c.label}
                    <span className="sr-only">{done ? '(mentioned)' : '(not mentioned yet)'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => addStarter(c.starter)}
                    aria-label={`Add a starter sentence: ${c.label}`}
                    className="shrink-0 px-2 py-0.5 rounded-md border border-surface-200 bg-white text-surface-500 hover:border-primary-300 hover:text-primary-600"
                  >
                    +
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <textarea
          id="free-text"
          value={freeText}
          onChange={(e) => updateField('freeText', e.target.value)}
          placeholder={"Example: I'm a 3rd-year CSE student at JNTU. Last summer I interned at Infosys for 2 months and tested their payroll APIs using Postman. I built a library app in React and Node that 200 students in my college use. I won 2nd prize at our college hackathon. I know Python, Java and SQL."}
          rows={7}
          readOnly={loading}
          aria-busy={loading}
          className="w-full px-4 py-3 rounded-xl border border-surface-200 focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none text-sm resize-y transition-all"
        />
        <div className="flex items-center justify-between mt-2">
          <span className="text-xs text-surface-400">
            {loading
              ? <span className="text-primary-600 animate-pulse">AI is reading your notes and filling in your resume…</span>
              : <>{freeText.length} characters {freeText.length > 0 && freeText.trim().length < MIN_CHARS ? `(min ${MIN_CHARS})` : freeText.length > 0 && '· 3–8 sentences works best'}</>}
          </span>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={handleGenerate}
            disabled={loading || freeText.trim().length < MIN_CHARS}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary-500 to-accent-500 text-white font-medium text-sm shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? <><Spinner /> Adding to your resume…</> : <><HiOutlineSparkles /> Add to my resume with AI</>}
          </motion.button>
        </div>
      </div>

      {result && (
        <div className="rounded-xl border border-surface-200 bg-white p-4 space-y-3" aria-live="polite">
          {result.changes.length ? (
            <div>
              <p className="text-sm font-semibold text-surface-800 flex items-center gap-1.5 mb-2">
                <HiOutlineCheckCircle className="text-green-500" /> What changed
              </p>
              <ul className="space-y-1">
                {result.changes.map((c) => (
                  <li key={c} className="text-sm text-surface-600 pl-5 relative before:content-['•'] before:absolute before:left-1.5 before:text-surface-400">{c}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-sm text-surface-600 flex items-center gap-1.5">
              <HiOutlineInformationCircle className="text-surface-400" /> No fields were changed — nothing new was found in your notes.
            </p>
          )}

          {result.alternativeSummary && (
            <div className="rounded-lg bg-primary-50/60 border border-primary-100 p-3">
              <p className="text-xs font-semibold text-primary-700 mb-1">AI's version of your summary (your current one was kept)</p>
              <p className="text-sm text-surface-700">{result.alternativeSummary}</p>
              <button type="button" onClick={useAltSummary} className="mt-2 text-xs font-medium text-primary-600 hover:text-primary-700">
                Use this summary instead
              </button>
            </div>
          )}

          {result.suggestions && (
            <p className="text-xs text-surface-500"><strong className="text-surface-600">Tip:</strong> {result.suggestions}</p>
          )}
          {result.provider === 'fallback' && (
            <p className="text-xs text-amber-700">AI service was unavailable, so a basic offline helper was used. Try again in a minute for better results.</p>
          )}
        </div>
      )}

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
        <p className="text-xs text-amber-700">
          <strong>Tip:</strong> Mention real numbers (users, %, marks, team size) and technologies. AI won't invent facts — it only polishes what you give it.
        </p>
      </div>
    </div>
  );
}
