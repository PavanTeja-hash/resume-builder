import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  HiOutlinePlus, HiOutlineDotsVertical, HiOutlineTrash, HiOutlineDuplicate, HiOutlinePencil, HiOutlineClock,
  HiOutlineUpload, HiOutlineMail, HiOutlineChatAlt2, HiOutlineBriefcase, HiOutlineArrowRight, HiOutlineAcademicCap,
} from 'react-icons/hi';
import useAuthStore from '../store/authStore';
import useResumeStore from '../store/resumeStore';
import AppNav from '../components/AppNav';
import ImportDialog from '../components/ImportDialog';
import EmptyState from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/Skeleton';
import Spinner from '../components/ui/Spinner';
import { authAPI, placementAPI, errorMessage } from '../services/api';
import { getTimeAgo, scoreTone } from '../utils/format';

function ResumeCard({ resume, onDelete, onDuplicate, duplicating }) {
  const [showMenu, setShowMenu] = useState(false);
  const navigate = useNavigate();
  const score = resume.atsScore ?? resume.ats_score ?? null;
  const open = () => navigate(`/builder/${resume.id}`);
  const tailoredFor = resume.aiGeneratedContent?.tailoredFor?.company;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      className="group relative bg-white rounded-2xl border border-surface-200/80 hover:border-primary-300 transition-all hover:shadow-lg overflow-hidden"
    >
      {/* The whole card opens the resume; a real button keeps it keyboard accessible */}
      <button type="button" onClick={open} className="block w-full text-left" aria-label={`Open ${resume.title}`}>
        <div className="h-40 bg-gradient-to-br from-surface-50 to-primary-50/40 p-5 relative" aria-hidden="true">
          <div className="space-y-2 w-3/4">
            <div className="h-3 w-24 bg-surface-800/80 rounded" />
            <div className="flex gap-2"><div className="h-1.5 w-14 bg-primary-200 rounded-full" /><div className="h-1.5 w-10 bg-primary-200 rounded-full" /></div>
            <div className="border-t border-surface-200 pt-2 mt-1">
              <div className="h-2 w-12 bg-surface-700 rounded mb-1.5" />
              {[0.9, 0.7, 0.8].map((w, i) => <div key={i} className="h-1.5 bg-surface-200 rounded-full mb-1" style={{ width: `${w * 100}%` }} />)}
            </div>
          </div>
          <div className="absolute bottom-3 left-4 px-2 py-0.5 rounded-md bg-white/90 text-[10px] font-medium text-surface-600 shadow-sm capitalize">
            {(resume.templateId || resume.template_id || 'classic-latex').replace(/-/g, ' ')}
          </div>
        </div>
        <div className="p-4 pr-24">
          <h3 className="font-semibold text-surface-900 truncate text-sm">{resume.title}</h3>
          <p className="flex items-center gap-1 text-xs text-surface-400 mt-1">
            <HiOutlineClock className="text-sm shrink-0" /> {getTimeAgo(resume.updatedAt || resume.updated_at)}
          </p>
          {tailoredFor && <p className="text-[11px] text-primary-600 mt-1 truncate">Tailored for {tailoredFor}</p>}
        </div>
      </button>

      {/* ATS score badge */}
      <div
        className={`absolute top-3 right-3 px-2 py-1 rounded-lg text-xs font-bold ring-1 ${scoreTone(score)}`}
        title={score == null ? 'Open and save the resume to calculate its ATS score' : `ATS score ${score}/100`}
      >
        {score == null ? 'ATS —' : `ATS ${score}`}
      </div>

      {/* Quick actions: always reachable by keyboard; visible on hover/focus on desktop */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1">
        <button
          type="button"
          onClick={() => onDuplicate(resume.id)}
          disabled={duplicating}
          aria-label={`Duplicate ${resume.title}`}
          title="Duplicate"
          className="p-2 rounded-lg text-surface-500 hover:bg-surface-100 hover:text-primary-600 transition-colors"
        >
          {duplicating ? <Spinner className="h-4 w-4" /> : <HiOutlineDuplicate />}
        </button>
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowMenu(!showMenu)}
            aria-expanded={showMenu}
            aria-haspopup="menu"
            aria-label={`More actions for ${resume.title}`}
            className="p-2 rounded-lg text-surface-500 hover:bg-surface-100"
          >
            <HiOutlineDotsVertical />
          </button>
          <AnimatePresence>
            {showMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} aria-hidden="true" />
                <motion.div
                  role="menu"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  onKeyDown={(e) => { if (e.key === 'Escape') setShowMenu(false); }}
                  className="absolute bottom-10 right-0 bg-white rounded-xl shadow-xl border border-surface-200 py-1 w-52 z-20"
                >
                  <MenuItem icon={HiOutlinePencil} label="Edit" onClick={open} autoFocus />
                  <MenuItem icon={HiOutlineDuplicate} label="Duplicate" onClick={() => { setShowMenu(false); onDuplicate(resume.id); }} />
                  <MenuItem icon={HiOutlineMail} label="Cover letter" to={`/cover-letter/${resume.id}`} />
                  <MenuItem icon={HiOutlineChatAlt2} label="Interview prep" to={`/interview/${resume.id}`} />
                  <MenuItem icon={HiOutlineTrash} label="Delete" danger onClick={() => { setShowMenu(false); onDelete(resume.id); }} />
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

function MenuItem({ icon: Icon, label, onClick, to, danger, autoFocus }) {
  const cls = `w-full px-3 py-2 text-left text-sm flex items-center gap-2 ${danger ? 'text-red-600 hover:bg-red-50' : 'text-surface-700 hover:bg-surface-50'}`;
  if (to) return <Link role="menuitem" to={to} className={cls}><Icon /> {label}</Link>;
  return <button role="menuitem" type="button" onClick={onClick} className={cls} autoFocus={autoFocus}><Icon /> {label}</button>;
}

// Students without a college can't see drives; a one-field prompt fixes that
function CollegePrompt() {
  const setUser = useAuthStore((s) => s.setUser);
  const [college, setCollege] = useState('');
  const [options, setOptions] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { authAPI.colleges().then((r) => setOptions(r.data.colleges || [])).catch(() => {}); }, []);
  const save = async (e) => {
    e.preventDefault();
    if (!college.trim()) return;
    setBusy(true);
    try {
      const res = await authAPI.updateMe({ college });
      setUser(res.data.user);
      toast.success('College saved — you can now see its placement drives');
    } catch (err) {
      toast.error(await errorMessage(err));
    }
    setBusy(false);
  };
  return (
    <form onSubmit={save} className="mb-8 rounded-2xl border border-primary-100 bg-primary-50/60 p-4 flex flex-col sm:flex-row sm:items-end gap-3">
      <div className="flex-1">
        <label htmlFor="college-prompt" className="flex items-center gap-1.5 text-sm font-semibold text-surface-800 mb-1">
          <HiOutlineAcademicCap className="text-primary-500" /> Add your college to see its placement drives
        </label>
        <input id="college-prompt" list="college-options" value={college} onChange={(e) => setCollege(e.target.value)} placeholder="e.g. JNTU Hyderabad"
          className="w-full px-3 py-2 rounded-lg border border-surface-200 bg-white text-sm" />
        <datalist id="college-options">{options.map((c) => <option key={c} value={c} />)}</datalist>
      </div>
      <button type="submit" disabled={busy || !college.trim()} className="px-4 py-2 rounded-lg text-sm font-semibold bg-primary-500 text-white hover:bg-primary-600 disabled:opacity-50">
        {busy ? 'Saving…' : 'Save college'}
      </button>
    </form>
  );
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { resumes, fetchResumes, createResume, deleteResume, duplicateResume, loading } = useResumeStore();
  const navigate = useNavigate();
  const [importOpen, setImportOpen] = useState(false);
  const [duplicating, setDuplicating] = useState(null);
  const [openDrives, setOpenDrives] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const isTpo = ['tpo', 'admin'].includes(user?.role);

  useEffect(() => { fetchResumes().finally(() => setLoaded(true)); }, [fetchResumes]);
  useEffect(() => {
    if (isTpo || !user?.college) return;
    placementAPI.drives().then((r) => setOpenDrives((r.data.drives || []).filter((d) => !d.application).length)).catch(() => {});
  }, [isTpo, user?.college]);

  const handleNew = async () => {
    const resume = await createResume({ title: 'My Resume' });
    if (resume) navigate(`/builder/${resume.id}`);
    else toast.error('Could not create a resume — check your connection');
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this resume? This cannot be undone.')) {
      await deleteResume(id);
      toast.success('Resume deleted');
    }
  };

  const handleDuplicate = async (id) => {
    setDuplicating(id);
    const dup = await duplicateResume(id);
    setDuplicating(null);
    if (dup) toast.success(`Duplicated as “${dup.title}”`);
    else toast.error('Could not duplicate');
  };

  const showSkeleton = (loading || !loaded) && !resumes.length;

  return (
    <div className="min-h-screen bg-surface-50">
      <AppNav />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {isTpo && (
          <Link to="/tpo" className="mb-6 flex items-center justify-between gap-3 rounded-2xl bg-surface-900 text-white p-4 hover:bg-surface-800">
            <span className="text-sm"><strong>Placement cell dashboard</strong> — students, drives and branding for {user?.college}</span>
            <HiOutlineArrowRight />
          </Link>
        )}
        {!isTpo && !user?.college && <CollegePrompt />}
        {!isTpo && openDrives > 0 && (
          <Link to="/drives" className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 hover:bg-emerald-100/60">
            <span className="flex items-center gap-2 text-sm text-emerald-900">
              <HiOutlineBriefcase className="text-lg" /> <strong>{openDrives} open placement drive{openDrives > 1 ? 's' : ''}</strong> at your college
            </span>
            <span className="text-sm font-semibold text-emerald-700 flex items-center gap-1">View <HiOutlineArrowRight /></span>
          </Link>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-surface-900">My Resumes</h1>
            <p className="text-surface-500 text-sm mt-1">Make one per job type — duplicate and tailor in a click.</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-surface-200 text-surface-700 rounded-xl font-medium text-sm hover:bg-surface-100"
            >
              <HiOutlineUpload className="text-lg" /> Import PDF
            </button>
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={handleNew}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-primary-500 text-white rounded-xl font-medium text-sm hover:bg-primary-600 transition-colors shadow-lg shadow-primary-500/25"
            >
              <HiOutlinePlus className="text-lg" /> New Resume
            </motion.button>
          </div>
        </div>

        {showSkeleton ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5" role="status" aria-label="Loading resumes">
            {Array.from({ length: 4 }, (_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : resumes.length === 0 ? (
          <EmptyState
            art="resume"
            title="No resumes yet"
            action={(
              <div className="flex flex-col sm:flex-row gap-2 justify-center">
                <button type="button" onClick={handleNew} className="px-6 py-3 bg-primary-500 text-white rounded-xl font-medium hover:bg-primary-600 shadow-lg shadow-primary-500/25">
                  Create your first resume
                </button>
                <button type="button" onClick={() => setImportOpen(true)} className="px-6 py-3 bg-white border border-surface-200 text-surface-700 rounded-xl font-medium hover:bg-surface-100">
                  Import an old PDF
                </button>
              </div>
            )}
          >
            Start from scratch in about 10 minutes, or import an old resume and let AI sort it into sections.
          </EmptyState>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={handleNew}
              className="min-h-[13rem] rounded-2xl border-2 border-dashed border-surface-300 hover:border-primary-400 flex flex-col items-center justify-center gap-3 text-surface-400 hover:text-primary-500 transition-all hover:bg-primary-50/50"
            >
              <HiOutlinePlus className="text-3xl" />
              <span className="font-medium text-sm">New Resume</span>
            </motion.button>
            <AnimatePresence>
              {resumes.map((r) => (
                <ResumeCard key={r.id} resume={r} onDelete={handleDelete} onDuplicate={handleDuplicate} duplicating={duplicating === r.id} />
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>

      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}
