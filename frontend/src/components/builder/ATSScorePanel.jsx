import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiOutlineLightBulb, HiOutlineCheckCircle, HiOutlineXCircle, HiOutlineChevronDown, HiOutlineSparkles } from 'react-icons/hi';
import { aiAPI } from '../../services/api';
import { computeATSScore, matchJobDescription } from '../../utils/atsScore';

// Live ATS score + job-description match. Usage: <ATSScorePanel resume={currentResume} />
// onTailor(jd): optional — shows "Tailor my resume" in the "Match a job" tab.
export default function ATSScorePanel({ resume, compact = false, onTailor }) {
  const [tab, setTab] = useState('score');
  const [open, setOpen] = useState(!compact);
  const [roleSkills, setRoleSkills] = useState([]);
  const [jd, setJd] = useState(() => {
    try { return localStorage.getItem(`jd:${resume?.id}`) || ''; } catch { return ''; }
  });

  const role = resume?.selectedRole;
  useEffect(() => {
    if (!role) { setRoleSkills([]); return; }
    aiAPI.getSkillsForRole(role)
      .then((res) => setRoleSkills(res.data.skills || []))
      .catch(() => setRoleSkills([]));
  }, [role]);

  useEffect(() => {
    try { localStorage.setItem(`jd:${resume?.id}`, jd); } catch { /* storage unavailable */ }
  }, [jd, resume?.id]);

  const ats = useMemo(() => computeATSScore(resume, roleSkills), [resume, roleSkills]);
  const match = useMemo(() => matchJobDescription(resume, jd), [resume, jd]);

  const shown = tab === 'score' ? ats.score : match.score;
  const color = shown >= 85 ? '#10b981' : shown >= 70 ? '#6366f1' : shown >= 50 ? '#f59e0b' : '#ef4444';
  const R = 34, C = 2 * Math.PI * R;

  return (
    <div className="bg-white rounded-2xl border border-surface-200 shadow-sm overflow-hidden">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="w-full flex items-center gap-4 p-4 text-left">
        <svg width="84" height="84" viewBox="0 0 84 84" className="shrink-0 -rotate-90">
          <circle cx="42" cy="42" r={R} stroke="#eef2f7" strokeWidth="8" fill="none" />
          <motion.circle
            cx="42" cy="42" r={R} stroke={color} strokeWidth="8" fill="none" strokeLinecap="round"
            strokeDasharray={C}
            animate={{ strokeDashoffset: C - (C * shown) / 100 }}
            transition={{ type: 'spring', stiffness: 60, damping: 15 }}
          />
          <text x="42" y="42" transform="rotate(90 42 42)" textAnchor="middle" dominantBaseline="central"
            fontSize="20" fontWeight="700" fill="#0f172a">{shown}</text>
        </svg>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-surface-400">
            {tab === 'score' ? 'ATS score' : 'Job match'}
          </p>
          <p className="text-lg font-bold text-surface-800" style={{ color }}>
            {tab === 'score' ? ats.grade : jd.trim().length < 30 ? 'Paste a job description' : `${match.score}% match`}
          </p>
          <p className="text-xs text-surface-500 truncate">
            {tab === 'score'
              ? (ats.tips[0] || 'Looking great — your resume is ATS ready.')
              : match.missing.length ? `${match.missing.length} keywords missing` : 'Checks your resume against a specific job'}
          </p>
        </div>
        <HiOutlineChevronDown className={`text-surface-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            <div className="px-4 pb-4">
              <div className="flex gap-1 p-1 bg-surface-100 rounded-xl mb-4">
                {[['score', 'ATS check'], ['jd', 'Match a job']].map(([id, label]) => (
                  <button key={id} type="button" onClick={() => setTab(id)} aria-pressed={tab === id}
                    className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition-all ${tab === id ? 'bg-white shadow-sm text-primary-600' : 'text-surface-500'}`}>
                    {label}
                  </button>
                ))}
              </div>

              {tab === 'score' ? (
                <div className="space-y-2">
                  {ats.checks.map((c) => (
                    <div key={c.id} className="flex items-start gap-2.5">
                      {c.ok
                        ? <HiOutlineCheckCircle className="text-emerald-500 mt-0.5 shrink-0" />
                        : <HiOutlineXCircle className="text-amber-500 mt-0.5 shrink-0" />}
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium text-surface-700">{c.label}</span>
                          <span className="text-surface-400 tabular-nums">{c.points}/{c.max}</span>
                        </div>
                        {c.tip && <p className="text-xs text-surface-500 mt-0.5">{c.tip}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  <textarea
                    value={jd}
                    onChange={(e) => setJd(e.target.value)}
                    rows={5}
                    placeholder="Paste the job description from the placement drive, LinkedIn or Naukri…"
                    className="w-full px-3 py-2 rounded-xl border border-surface-200 focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none text-sm resize-y"
                  />
                  {jd.trim().length >= 30 && (
                    <>
                      {match.matched.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-emerald-600 mb-1.5">Already on your resume</p>
                          <div className="flex flex-wrap gap-1.5">
                            {match.matched.map((k) => (
                              <span key={k} className="px-2 py-0.5 rounded-md text-xs bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">{k}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {match.missing.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-amber-600 mb-1.5">Missing from your resume</p>
                          <div className="flex flex-wrap gap-1.5">
                            {match.missing.map((k) => (
                              <span key={k} className="px-2 py-0.5 rounded-md text-xs bg-amber-50 text-amber-700 ring-1 ring-amber-200">{k}</span>
                            ))}
                          </div>
                          <p className="flex gap-1.5 text-xs text-surface-500 mt-2">
                            <HiOutlineLightBulb className="shrink-0 mt-0.5 text-amber-500" />
                            Add these to your skills or project bullets — but only ones you actually know. Interviewers will ask.
                          </p>
                        </div>
                      )}
                      {onTailor && (
                        <div className="rounded-xl bg-primary-50/70 border border-primary-100 p-3">
                          <button
                            type="button"
                            onClick={() => onTailor(jd)}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-primary-500 to-accent-500 text-white shadow-md shadow-primary-500/20 hover:shadow-primary-500/40 transition-shadow"
                          >
                            <HiOutlineSparkles /> Tailor my resume
                          </button>
                          <p className="text-[11px] text-surface-500 mt-1.5 text-center">
                            Makes a new copy worded for this job. Your original stays as it is, and no new skills are added.
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
