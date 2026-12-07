import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { HiOutlineArrowLeft, HiOutlineChevronDown, HiOutlineLightBulb, HiOutlineRefresh } from 'react-icons/hi';
import AppNav from '../components/AppNav';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import { RowSkeleton } from '../components/ui/Skeleton';
import { resumeAPI, aiAPI, errorMessage } from '../services/api';

const TYPE_TONE = {
  Project: 'bg-primary-50 text-primary-700',
  Technical: 'bg-sky-50 text-sky-700',
  HR: 'bg-amber-50 text-amber-700',
};

export default function InterviewPrepPage() {
  const { id } = useParams();
  const [resume, setResume] = useState(null);
  const [questions, setQuestions] = useState(() => {
    try { return JSON.parse(localStorage.getItem(`iq:${id}`) || 'null'); } catch { return null; }
  });
  const [open, setOpen] = useState({});
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('All');

  useEffect(() => { resumeAPI.get(id).then((r) => setResume(r.data.resume)).catch(() => setResume(false)); }, [id]);

  const generate = async () => {
    setBusy(true);
    try {
      const res = await aiAPI.interviewPrep(id);
      setQuestions(res.data.questions);
      setOpen({});
      try { localStorage.setItem(`iq:${id}`, JSON.stringify(res.data.questions)); } catch { /* storage full */ }
      toast.success('10 questions ready. Tap one to see the answer hint.');
    } catch (err) {
      toast.error(await errorMessage(err, 'Could not prepare questions'));
    }
    setBusy(false);
  };

  const shown = (questions || []).map((q, i) => ({ ...q, i })).filter((q) => filter === 'All' || q.type === filter);

  return (
    <div className="min-h-screen bg-surface-50">
      <AppNav />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <Link to={`/builder/${id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-surface-600 hover:text-primary-700 mb-5">
          <HiOutlineArrowLeft /> Back to resume
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl sm:text-4xl text-surface-900">Interview prep</h1>
            <p className="text-base text-surface-600 mt-2">
              The 10 questions you're most likely to be asked{resume?.selectedRole ? ` for ${resume.selectedRole}` : ''}, based on your own projects and skills.
            </p>
          </div>
          {questions && (
            <button type="button" onClick={generate} disabled={busy} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold bg-white border border-surface-300 text-surface-800 hover:bg-surface-100 transition-colors disabled:opacity-60 shrink-0">
              {busy ? <Spinner /> : <HiOutlineRefresh />} New set
            </button>
          )}
        </div>

        {resume === false ? (
          <p className="text-red-600 text-sm">We could not open this resume. <Link to="/dashboard" className="underline">Back to dashboard</Link></p>
        ) : busy && !questions ? (
          <div role="status" aria-label="Preparing questions"><RowSkeleton rows={10} /></div>
        ) : !questions ? (
          <EmptyState
            art="questions"
            title="Practise with your own resume"
            action={(
              <button type="button" onClick={generate} disabled={busy || !resume} className="inline-flex items-center gap-2 px-6 py-3 rounded-lg font-semibold bg-primary-600 hover:bg-primary-700 transition-colors text-white disabled:opacity-60">
                {busy && <Spinner />} Generate my questions
              </button>
            )}
          >
            We read your projects, internships and skills and ask what a campus interviewer would, with a short hint on how to answer each.
          </EmptyState>
        ) : (
          <>
            <div className="flex gap-1.5 mb-4 overflow-x-auto" role="group" aria-label="Filter questions">
              {['All', 'Project', 'Technical', 'HR'].map((t) => (
                <button key={t} type="button" onClick={() => setFilter(t)} aria-pressed={filter === t}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${filter === t ? 'bg-surface-900 text-white' : 'bg-white border border-surface-200 text-surface-600'}`}>
                  {t}
                </button>
              ))}
            </div>
            <ol className="space-y-2">
              {shown.map((q) => (
                <li key={q.i} className="bg-white rounded-2xl border border-surface-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpen((o) => ({ ...o, [q.i]: !o[q.i] }))}
                    aria-expanded={!!open[q.i]}
                    aria-controls={`hint-${q.i}`}
                    className="w-full flex items-start gap-3 p-4 text-left"
                  >
                    <span className="w-7 h-7 rounded-full bg-surface-100 text-surface-600 text-xs font-bold flex items-center justify-center shrink-0">{q.i + 1}</span>
                    <span className="flex-1 min-w-0">
                      <span className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold mb-1 ${TYPE_TONE[q.type] || TYPE_TONE.Technical}`}>{q.type}</span>
                      <span className="block text-base font-medium text-surface-900">{q.q}</span>
                    </span>
                    <HiOutlineChevronDown className={`mt-1 text-surface-400 transition-transform shrink-0 ${open[q.i] ? 'rotate-180' : ''}`} />
                  </button>
                  <AnimatePresence initial={false}>
                    {open[q.i] && (
                      <motion.div id={`hint-${q.i}`} initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                        <p className="mx-4 mb-4 ml-14 flex gap-2 rounded-xl bg-amber-50 border border-amber-100 p-3 text-sm text-amber-900">
                          <HiOutlineLightBulb className="shrink-0 mt-0.5 text-amber-500" /> {q.hint}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              ))}
            </ol>
            <p className="text-xs text-surface-400 mt-4">Tip: answer out loud in under 2 minutes. Use real numbers from your resume.</p>
          </>
        )}
      </main>
    </div>
  );
}
