import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { HiOutlineLightBulb, HiOutlineSparkles, HiOutlineChevronDown, HiOutlineChevronUp } from 'react-icons/hi';
import { aiAPI } from '../../services/api';
import { splitLines } from '../../utils/resumeData';
import Spinner from '../ui/Spinner';

const QUESTIONS = [
  { key: 'problem', label: 'What problem does it solve, or why did you build it?', placeholder: 'Students had no easy way to buy or sell used textbooks on campus' },
  { key: 'built', label: 'What did you build? What was your part?', placeholder: 'A website where students list books and chat with buyers. I made the frontend and login. Team of 3.' },
  { key: 'impact', label: 'Any result? (users, accuracy, marks, award, speed)', placeholder: '200+ students used it in the first month; got an A in the course' },
];

// Sentence starters a student can drop into the description and complete
const STARTERS = [
  'Built a … using …',
  'Designed and implemented … to …',
  'Integrated … for …',
  'Improved … by …%',
  'Collaborated with a team of … to …',
  'Deployed the app on … and …',
];

export default function ProjectAssist({ entry, onChange }) {
  const [open, setOpen] = useState(false);
  const [answers, setAnswers] = useState({ problem: '', built: '', impact: '' });
  const [loading, setLoading] = useState(false);

  const description = entry.description || '';
  const answered = Object.values(answers).filter((a) => a.trim()).length;

  const appendLines = (lines) => {
    const have = splitLines(description);
    const fresh = lines.filter((l) => !have.some((h) => h.toLowerCase() === l.toLowerCase()));
    if (fresh.length) onChange({ description: [...have, ...fresh].join('\n') });
    return fresh.length;
  };

  const insertStarter = (starter) => {
    const base = description.replace(/\s+$/, '');
    onChange({ description: base ? `${base}\n${starter}` : starter });
  };

  const generate = async () => {
    if (!answered) { toast.error('Answer at least one question first'); return; }
    setLoading(true);
    try {
      const res = await aiAPI.projectDescription({ title: entry.title, techStack: entry.techStack, ...answers });
      const added = appendLines(res.data.bullets || []);
      if (added) {
        toast.success(`Added ${added} bullet point${added === 1 ? '' : 's'} to the description — edit them freely`);
        setOpen(false);
      } else {
        toast('Those points are already in your description');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not write the description. Try again.');
    }
    setLoading(false);
  };

  return (
    <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/60">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-amber-800"
      >
        <span className="flex items-center gap-1.5"><HiOutlineLightBulb className="text-sm" /> Help me write this</span>
        {open ? <HiOutlineChevronUp /> : <HiOutlineChevronDown />}
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="px-3 pb-3 space-y-3">
              <p className="text-[11px] text-amber-800/80">
                Answer in your own words — short phrases are fine. AI turns them into resume bullet points and adds them to your description (nothing you wrote is removed).
              </p>
              {QUESTIONS.map((q) => (
                <div key={q.key}>
                  <label htmlFor={`pa-${q.key}`} className="block text-xs font-medium text-surface-600 mb-1">{q.label}</label>
                  <textarea
                    id={`pa-${q.key}`}
                    rows={2}
                    value={answers[q.key]}
                    onChange={(e) => setAnswers((a) => ({ ...a, [q.key]: e.target.value }))}
                    placeholder={q.placeholder}
                    className="w-full px-3 py-2 rounded-lg border border-surface-200 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 outline-none text-sm resize-none bg-white"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={generate}
                disabled={loading || !answered}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-gradient-to-r from-primary-500 to-accent-500 text-white disabled:opacity-50"
              >
                {loading ? <Spinner className="h-3.5 w-3.5" /> : <HiOutlineSparkles />}
                {loading ? 'Writing your bullet points…' : 'Write bullet points for me'}
              </button>

              <div className="pt-1 border-t border-amber-200/70">
                <p className="text-[11px] font-medium text-surface-500 mt-2 mb-1.5">Or start a line yourself and fill in the blanks:</p>
                <div className="flex flex-wrap gap-1.5">
                  {STARTERS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => insertStarter(s)}
                      className="px-2 py-1 rounded-md bg-white border border-surface-200 text-[11px] text-surface-600 hover:border-amber-300 hover:text-amber-800"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
