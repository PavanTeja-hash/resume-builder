import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { HiOutlineClock, HiOutlineCheckCircle, HiOutlineChevronDown, HiOutlineOfficeBuilding } from 'react-icons/hi';
import AppNav from '../components/AppNav';
import EmptyState from '../components/ui/EmptyState';
import Spinner from '../components/ui/Spinner';
import { RowSkeleton } from '../components/ui/Skeleton';
import { placementAPI, resumeAPI, errorMessage } from '../services/api';
import { normalizeResume } from '../utils/resumeData';
import { matchJobDescription } from '../utils/atsScore';
import useAuthStore from '../store/authStore';

const timeLeft = (deadline) => {
  const ms = new Date(deadline) - Date.now();
  if (ms <= 0) return 'Closed';
  const h = Math.floor(ms / 3600000);
  if (h < 24) return `${h}h left`;
  return `${Math.floor(h / 24)} days left`;
};

function DriveCard({ drive, resumes, onApplied }) {
  const [resumeId, setResumeId] = useState(drive.application?.resumeId || resumes[0]?.id || '');
  const [showJd, setShowJd] = useState(false);
  const [busy, setBusy] = useState(false);
  const chosen = resumes.find((r) => r.id === resumeId);
  // Same matcher as the builder's "Match a job" tab
  const match = useMemo(() => (chosen && drive.jd ? matchJobDescription(normalizeResume(chosen), drive.jd) : null), [chosen, drive.jd]);
  const applied = drive.application;
  const urgent = new Date(drive.deadline) - Date.now() < 48 * 3600000;

  const apply = async () => {
    if (!resumeId) return;
    setBusy(true);
    try {
      const res = await placementAPI.apply(drive.id, resumeId);
      onApplied(drive.id, res.data.application);
      toast.success(applied ? 'Application updated with this resume' : `Applied to ${drive.company}!`);
    } catch (err) {
      toast.error(await errorMessage(err, 'Could not apply'));
    }
    setBusy(false);
  };

  return (
    <article className="bg-white rounded-2xl border border-surface-200 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex gap-3 min-w-0">
          <span className="w-11 h-11 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center text-xl shrink-0"><HiOutlineOfficeBuilding /></span>
          <div className="min-w-0">
            <h2 className="font-semibold text-surface-900">{drive.company}</h2>
            <p className="text-sm text-surface-600">{drive.role}</p>
          </div>
        </div>
        <span className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg shrink-0 ${urgent ? 'bg-red-50 text-red-600' : 'bg-surface-100 text-surface-600'}`}>
          <HiOutlineClock /> {timeLeft(drive.deadline)}
        </span>
      </div>
      <p className="text-xs text-surface-400 mt-2">
        Apply by {new Date(drive.deadline).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
      </p>

      {drive.jd && (
        <div className="mt-3">
          <button type="button" onClick={() => setShowJd(!showJd)} aria-expanded={showJd} className="flex items-center gap-1 text-xs font-medium text-primary-600">
            Job description <HiOutlineChevronDown className={`transition-transform ${showJd ? 'rotate-180' : ''}`} />
          </button>
          {showJd && <p className="mt-2 text-sm text-surface-600 whitespace-pre-line bg-surface-50 rounded-xl p-3 max-h-60 overflow-y-auto">{drive.jd}</p>}
        </div>
      )}

      {resumes.length ? (
        <div className="mt-4 flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex-1 min-w-0">
            <label htmlFor={`resume-${drive.id}`} className="block text-xs font-medium text-surface-500 mb-1">Resume to send</label>
            <select id={`resume-${drive.id}`} value={resumeId} onChange={(e) => setResumeId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-surface-200 text-sm bg-white">
              {resumes.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
            </select>
          </div>
          {match && match.score > 0 && (
            <div className="text-center sm:px-2" aria-label={`Job description match ${match.score} percent`}>
              <p className={`text-xl font-bold ${match.score >= 70 ? 'text-emerald-600' : match.score >= 45 ? 'text-amber-600' : 'text-red-500'}`}>{match.score}%</p>
              <p className="text-[10px] uppercase tracking-wide text-surface-400">JD match</p>
            </div>
          )}
          <button
            type="button"
            onClick={apply}
            disabled={busy || !resumeId}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold shrink-0 disabled:opacity-60 ${
              applied ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100' : 'bg-primary-500 text-white hover:bg-primary-600 shadow-md shadow-primary-500/20'
            }`}
          >
            {busy ? <Spinner /> : applied && <HiOutlineCheckCircle />}
            {applied ? (applied.resumeId === resumeId ? 'Applied' : 'Update application') : 'Apply with this resume'}
          </button>
        </div>
      ) : (
        <p className="mt-4 text-sm text-surface-500"><Link to="/dashboard" className="text-primary-600 font-medium">Create a resume</Link> to apply.</p>
      )}
      {match && match.missing.length > 0 && (
        <p className="mt-2 text-xs text-surface-500">
          Missing from this resume: {match.missing.slice(0, 6).join(', ')}.{' '}
          <Link to={`/builder/${resumeId}`} className="text-primary-600 font-medium">Improve it</Link> (only add what you really know).
        </p>
      )}
    </article>
  );
}

export default function DrivesPage() {
  const user = useAuthStore((s) => s.user);
  const [drives, setDrives] = useState(null);
  const [needsCollege, setNeedsCollege] = useState(false);
  const [resumes, setResumes] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([placementAPI.drives(), resumeAPI.list()])
      .then(([d, r]) => { setDrives(d.data.drives || []); setNeedsCollege(!!d.data.needsCollege); setResumes(r.data.resumes || []); })
      .catch(async (err) => setError(await errorMessage(err, 'Could not load drives')));
  }, []);

  const onApplied = (id, application) => setDrives((list) => list.map((d) => (d.id === id ? { ...d, application } : d)));

  return (
    <div className="min-h-screen bg-surface-50">
      <AppNav />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl font-bold text-surface-900">Placement drives</h1>
        <p className="text-sm text-surface-500 mb-6">{user?.college ? `Open drives at ${user.college}` : 'Drives posted by your placement cell'} — pick a resume, check your match, apply.</p>
        {error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : drives === null ? (
          <div role="status" aria-label="Loading drives"><RowSkeleton rows={3} /></div>
        ) : needsCollege ? (
          <EmptyState art="drives" title="Add your college first" action={<Link to="/dashboard" className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-primary-500 text-white">Add college on the dashboard</Link>}>
            Drives are posted by your college's placement cell. Tell us your college to see them.
          </EmptyState>
        ) : !drives.length ? (
          <EmptyState art="drives" title="No open drives right now">
            When your placement cell posts a drive, it appears here. Meanwhile, keep your resume's ATS score high.
          </EmptyState>
        ) : (
          <div className="space-y-4">
            {drives.map((d) => <DriveCard key={d.id} drive={d} resumes={resumes} onApplied={onApplied} />)}
          </div>
        )}
      </main>
    </div>
  );
}
