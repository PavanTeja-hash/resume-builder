import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  HiOutlineUsers, HiOutlineBriefcase, HiOutlineColorSwatch, HiOutlineDownload, HiOutlineTrash, HiOutlinePlus,
  HiOutlineSearch, HiOutlineArchive, HiOutlineUpload,
} from 'react-icons/hi';
import AppNav from '../components/AppNav';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import { RowSkeleton } from '../components/ui/Skeleton';
import { applyAccent } from '../components/ui/Brand';
import { placementAPI, errorMessage, saveBlob } from '../services/api';
import useAuthStore from '../store/authStore';
import { scoreTone, getTimeAgo } from '../utils/format';

const inputCls = 'w-full px-3 py-2 rounded-lg border border-surface-200 focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none text-sm bg-white';

// CSV with formula-injection protection, opened correctly by Excel (BOM)
function downloadCsv(rows, fileName) {
  const cell = (v) => {
    const s = String(v ?? '');
    return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  const csv = `﻿${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`;
  saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), fileName);
}

const Bar = ({ value }) => (
  <div className="flex items-center gap-2">
    <div className="w-16 sm:w-20 h-1.5 rounded-full bg-surface-100 overflow-hidden" aria-hidden="true">
      <div className={`h-full rounded-full ${value >= 75 ? 'bg-emerald-500' : value >= 50 ? 'bg-amber-500' : 'bg-red-400'}`} style={{ width: `${value}%` }} />
    </div>
    <span className="text-xs tabular-nums text-surface-600">{value}%</span>
  </div>
);

// ---------------------------------------------------------------------------
function StudentsTab() {
  const [students, setStudents] = useState(null);
  const [q, setQ] = useState('');
  const [branch, setBranch] = useState('');
  const [minScore, setMinScore] = useState(0);
  const [sort, setSort] = useState('ats');

  useEffect(() => {
    placementAPI.students().then((r) => setStudents(r.data.students || [])).catch(async (err) => { toast.error(await errorMessage(err)); setStudents([]); });
  }, []);

  const branches = useMemo(() => [...new Set((students || []).map((s) => s.branch).filter(Boolean))].sort(), [students]);
  const shown = useMemo(() => (students || [])
    .filter((s) => !branch || s.branch === branch)
    .filter((s) => (s.atsScore ?? 0) >= minScore)
    .filter((s) => !q || `${s.fullName} ${s.email} ${s.targetRole}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (sort === 'name' ? a.fullName.localeCompare(b.fullName)
      : sort === 'completion' ? b.completion - a.completion
        : (b.atsScore ?? -1) - (a.atsScore ?? -1))), [students, branch, minScore, q, sort]);

  const exportCsv = () => downloadCsv(
    [['Name', 'Email', 'Branch', 'Target role', 'Completion %', 'ATS score', 'Resumes', 'Last edited'],
      ...shown.map((s) => [s.fullName, s.email, s.branch, s.targetRole, s.completion, s.atsScore ?? '', s.resumeCount, s.updatedAt ? new Date(s.updatedAt).toISOString().slice(0, 10) : ''])],
    `students_${new Date().toISOString().slice(0, 10)}.csv`,
  );

  if (students === null) return <div role="status" aria-label="Loading students"><RowSkeleton rows={6} /></div>;
  if (!students.length) {
    return (
      <EmptyState art="students" title="No students yet">
        Students appear here when they sign up with your college name. Share the app link with your batch — they pick your college during sign-up.
      </EmptyState>
    );
  }

  const avg = (k) => Math.round(students.reduce((a, s) => a + (s[k] ?? 0), 0) / students.length);
  return (
    <div>
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[['Students', students.length], ['Avg. completion', `${avg('completion')}%`], ['Avg. ATS score', avg('atsScore')]].map(([label, v]) => (
          <div key={label} className="bg-white rounded-2xl border border-surface-200 p-3 sm:p-4">
            <p className="text-[11px] sm:text-xs text-surface-500">{label}</p>
            <p className="text-xl sm:text-2xl font-bold text-surface-900">{v}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-2 mb-4">
        <div className="relative flex-1">
          <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, role…" aria-label="Search students" className={`${inputCls} pl-9`} />
        </div>
        <div className="grid grid-cols-3 lg:flex gap-2">
          <select value={branch} onChange={(e) => setBranch(e.target.value)} aria-label="Filter by branch" className={inputCls}>
            <option value="">All branches</option>
            {branches.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <select value={minScore} onChange={(e) => setMinScore(Number(e.target.value))} aria-label="Minimum ATS score" className={inputCls}>
            {[0, 50, 60, 70, 80, 90].map((n) => <option key={n} value={n}>{n ? `ATS ≥ ${n}` : 'Any score'}</option>)}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort by" className={inputCls}>
            <option value="ats">Sort: ATS</option><option value="completion">Sort: completion</option><option value="name">Sort: name</option>
          </select>
        </div>
        <button type="button" onClick={exportCsv} disabled={!shown.length} className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-surface-900 text-white hover:bg-surface-800 disabled:opacity-50 shrink-0">
          <HiOutlineDownload /> Export CSV
        </button>
      </div>
      <p className="text-xs text-surface-400 mb-2" aria-live="polite">{shown.length} of {students.length} students</p>

      {/* Table on larger screens, cards on phones */}
      <div className="hidden md:block bg-white rounded-2xl border border-surface-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface-50 text-left text-xs text-surface-500">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Student</th>
              <th scope="col" className="px-4 py-3 font-medium">Branch</th>
              <th scope="col" className="px-4 py-3 font-medium">Target role</th>
              <th scope="col" className="px-4 py-3 font-medium">Completion</th>
              <th scope="col" className="px-4 py-3 font-medium">ATS</th>
              <th scope="col" className="px-4 py-3 font-medium">Last edited</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100">
            {shown.map((s) => (
              <tr key={s.id} className="hover:bg-surface-50/60">
                <td className="px-4 py-3"><p className="font-medium text-surface-800">{s.fullName}</p><p className="text-xs text-surface-400">{s.email}</p></td>
                <td className="px-4 py-3 text-surface-600">{s.branch || '—'}</td>
                <td className="px-4 py-3 text-surface-600">{s.targetRole || '—'}</td>
                <td className="px-4 py-3"><Bar value={s.completion} /></td>
                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-md text-xs font-bold ring-1 ${scoreTone(s.atsScore)}`}>{s.atsScore ?? '—'}</span></td>
                <td className="px-4 py-3 text-xs text-surface-500">{s.updatedAt ? getTimeAgo(s.updatedAt).replace('Edited ', '') : 'No resume'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="md:hidden space-y-2">
        {shown.map((s) => (
          <li key={s.id} className="bg-white rounded-2xl border border-surface-200 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium text-surface-800 truncate">{s.fullName}</p>
                <p className="text-xs text-surface-400 truncate">{[s.branch, s.targetRole].filter(Boolean).join(' · ') || s.email}</p>
              </div>
              <span className={`px-2 py-0.5 rounded-md text-xs font-bold ring-1 shrink-0 ${scoreTone(s.atsScore)}`}>ATS {s.atsScore ?? '—'}</span>
            </div>
            <div className="mt-2"><Bar value={s.completion} /></div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
function DrivesTab() {
  const [drives, setDrives] = useState(null);
  const [form, setForm] = useState({ company: '', role: '', deadline: '', jd: '' });
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [zipping, setZipping] = useState(null);

  const load = () => placementAPI.drives().then((r) => setDrives(r.data.drives || [])).catch(async (err) => { toast.error(await errorMessage(err)); setDrives([]); });
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await placementAPI.createDrive({ ...form, deadline: new Date(form.deadline).toISOString() });
      toast.success(`Drive for ${form.company} is live — students can apply now`);
      setForm({ company: '', role: '', deadline: '', jd: '' });
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(await errorMessage(err, 'Could not create the drive'));
    }
    setCreating(false);
  };

  const remove = async (d) => {
    if (!window.confirm(`Delete the ${d.company} drive and its ${d.applicants} application(s)?`)) return;
    try { await placementAPI.deleteDrive(d.id); toast.success('Drive deleted'); load(); } catch (err) { toast.error(await errorMessage(err)); }
  };

  const zip = async (d) => {
    setZipping(d.id);
    const t = toast.loading(`Preparing ${d.applicants} resume PDF${d.applicants > 1 ? 's' : ''}…`);
    try {
      const res = await placementAPI.zip(d.id);
      saveBlob(new Blob([res.data], { type: 'application/zip' }), `${d.company}_${d.role}_applicants.zip`.replace(/[^\w.-]+/g, '_'));
      toast.success('ZIP downloaded', { id: t });
    } catch (err) {
      toast.error(await errorMessage(err, 'Could not build the ZIP'), { id: t });
    }
    setZipping(null);
  };

  const minDeadline = new Date(Date.now() + 3600000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button type="button" onClick={() => setShowForm(true)} className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-primary-500 text-white hover:bg-primary-600">
          <HiOutlinePlus /> New drive
        </button>
      </div>

      <Modal open={showForm} onClose={() => setShowForm(false)} title="Create a placement drive" size="lg">
        <form onSubmit={create} className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="d-company" className="block text-xs font-medium text-surface-500 mb-1">Company *</label>
              <input id="d-company" required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="TCS" className={inputCls} />
            </div>
            <div>
              <label htmlFor="d-role" className="block text-xs font-medium text-surface-500 mb-1">Role *</label>
              <input id="d-role" required value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="Assistant System Engineer" className={inputCls} />
            </div>
          </div>
          <div>
            <label htmlFor="d-deadline" className="block text-xs font-medium text-surface-500 mb-1">Application deadline *</label>
            <input id="d-deadline" type="datetime-local" required min={minDeadline} value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label htmlFor="d-jd" className="block text-xs font-medium text-surface-500 mb-1">Job description</label>
            <textarea id="d-jd" rows={7} value={form.jd} onChange={(e) => setForm({ ...form, jd: e.target.value })} placeholder="Paste the JD — students see their match score against it" className={`${inputCls} resize-y`} />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg text-sm text-surface-600 hover:bg-surface-100">Cancel</button>
            <button type="submit" disabled={creating} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-primary-500 text-white hover:bg-primary-600 disabled:opacity-60">
              {creating && <Spinner />} Publish drive
            </button>
          </div>
        </form>
      </Modal>

      {drives === null ? (
        <div role="status" aria-label="Loading drives"><RowSkeleton rows={3} /></div>
      ) : !drives.length ? (
        <EmptyState art="drives" title="No drives yet" action={<button type="button" onClick={() => setShowForm(true)} className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-primary-500 text-white">Create your first drive</button>}>
          Post a company's drive with its JD and deadline. Students apply with one tap and you download every resume as one ZIP.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {drives.map((d) => {
            const closed = new Date(d.deadline) < new Date();
            return (
              <li key={d.id} className="bg-white rounded-2xl border border-surface-200 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-surface-900">{d.company} <span className="font-normal text-surface-500">· {d.role}</span></p>
                  <p className="text-xs text-surface-500 mt-0.5">
                    <span className={closed ? 'text-red-500' : 'text-emerald-600'}>{closed ? 'Closed' : 'Open'}</span>
                    {' '}· deadline {new Date(d.deadline).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button type="button" onClick={() => setViewing(d)} className="px-3 py-1.5 rounded-lg text-sm font-medium bg-surface-100 text-surface-700 hover:bg-surface-200">
                    {d.applicants} applicant{d.applicants === 1 ? '' : 's'}
                  </button>
                  <button type="button" onClick={() => zip(d)} disabled={!d.applicants || zipping === d.id} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-surface-900 text-white hover:bg-surface-800 disabled:opacity-40">
                    {zipping === d.id ? <Spinner /> : <HiOutlineArchive />} ZIP of PDFs
                  </button>
                  <button type="button" onClick={() => remove(d)} aria-label={`Delete ${d.company} drive`} className="p-2 rounded-lg text-surface-400 hover:text-red-600 hover:bg-red-50">
                    <HiOutlineTrash />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <ApplicantsModal drive={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}

function ApplicantsModal({ drive, onClose }) {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    if (!drive) return;
    setRows(null);
    placementAPI.applicants(drive.id).then((r) => setRows(r.data.applicants || [])).catch(() => setRows([]));
  }, [drive]);
  return (
    <Modal open={!!drive} onClose={onClose} title={drive ? `${drive.company} — applicants` : ''} size="lg">
      {rows === null ? <RowSkeleton rows={3} /> : !rows.length ? (
        <p className="text-sm text-surface-500 py-6 text-center">No applications yet.</p>
      ) : (
        <ul className="divide-y divide-surface-100">
          {rows.map((a) => (
            <li key={a.userId} className="py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-surface-800 truncate">{a.fullName}</p>
                <p className="text-xs text-surface-400 truncate">{[a.branch, a.email].filter(Boolean).join(' · ')}</p>
              </div>
              <div className="flex gap-1.5 shrink-0 text-xs">
                <span className="px-2 py-0.5 rounded-md bg-surface-100 text-surface-700" title="Job description match">JD {a.matchScore ?? '—'}%</span>
                <span className={`px-2 py-0.5 rounded-md font-bold ring-1 ${scoreTone(a.atsScore)}`}>ATS {a.atsScore ?? '—'}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------------------
const PRESETS = ['#4f46e5', '#0ea5e9', '#059669', '#dc2626', '#d97706', '#7c3aed', '#be185d', '#0f766e'];

function BrandingTab() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const [logo, setLogo] = useState(user?.branding?.logo || null);
  const [accent, setAccent] = useState(user?.branding?.accentColor || '#4f46e5');
  const [busy, setBusy] = useState(false);

  // Live preview of the accent on this page; restored if not saved
  useEffect(() => { applyAccent(accent); }, [accent]);
  useEffect(() => () => applyAccent(useAuthStore.getState().user?.branding?.accentColor), []);

  const onLogo = (file) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) { toast.error('Use a PNG, JPG or WebP image'); return; }
    if (file.size > 200 * 1024) { toast.error('Logo must be under 200 KB'); return; }
    const reader = new FileReader();
    reader.onload = () => setLogo(reader.result);
    reader.readAsDataURL(file);
  };

  const save = async () => {
    setBusy(true);
    try {
      const res = await placementAPI.branding({ logo: logo || null, accentColor: accent });
      setUser({ ...user, branding: res.data.branding });
      toast.success('Branding saved — students see it the next time they open the app');
    } catch (err) {
      toast.error(await errorMessage(err, 'Could not save branding'));
    }
    setBusy(false);
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-2xl border border-surface-200 p-5 space-y-5">
        <div>
          <p className="text-sm font-semibold text-surface-800 mb-2">College logo</p>
          <div className="flex items-center gap-4">
            <div className="w-24 h-16 rounded-xl border border-dashed border-surface-300 flex items-center justify-center bg-surface-50 overflow-hidden">
              {logo ? <img src={logo} alt="College logo preview" className="max-h-14 max-w-[88px] object-contain" /> : <span className="text-xs text-surface-400">No logo</span>}
            </div>
            <div className="flex flex-col gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-surface-100 text-surface-700 hover:bg-surface-200 cursor-pointer focus-within:ring-2 focus-within:ring-primary-400">
                <HiOutlineUpload /> Upload
                <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { onLogo(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
              {logo && <button type="button" onClick={() => setLogo(null)} className="text-xs text-red-600 text-left">Remove</button>}
            </div>
          </div>
          <p className="text-xs text-surface-400 mt-2">PNG, JPG or WebP, under 200 KB. A wide logo on a transparent background looks best.</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-surface-800 mb-2" id="accent-label">Accent colour</p>
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-labelledby="accent-label">
            {PRESETS.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={accent === c} aria-label={c} onClick={() => setAccent(c)}
                className={`w-8 h-8 rounded-full ring-offset-2 ${accent === c ? 'ring-2 ring-surface-900' : ''}`} style={{ background: c }} />
            ))}
            <label className="flex items-center gap-2 ml-1 text-xs text-surface-500">
              Custom <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="w-9 h-9 rounded cursor-pointer border border-surface-200" />
            </label>
          </div>
          <p className="text-xs text-surface-400 mt-2">Very light colours are darkened automatically so text stays readable.</p>
        </div>
        <button type="button" onClick={save} disabled={busy} className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-primary-500 text-white hover:bg-primary-600 disabled:opacity-60">
          {busy && <Spinner />} Save branding
        </button>
      </div>

      <div className="bg-surface-100 rounded-2xl p-5" aria-label="Preview">
        <p className="text-xs font-semibold uppercase tracking-wide text-surface-400 mb-3">What students see</p>
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="h-12 border-b border-surface-200 px-4 flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-primary-500 text-white text-xs font-bold flex items-center justify-center">R</span>
            <span className="font-bold text-sm">ResumeAI</span>
            {logo && <><span className="w-px h-5 bg-surface-200 mx-1" /><img src={logo} alt="" className="h-7 max-w-[90px] object-contain" /></>}
          </div>
          <div className="p-4 space-y-3">
            <div className="flex gap-2">
              <span className="px-3 py-1.5 rounded-lg bg-primary-100 text-primary-700 text-xs font-medium">Education</span>
              <span className="px-3 py-1.5 rounded-lg text-surface-400 text-xs">Projects</span>
            </div>
            <div className="h-2 w-2/3 rounded-full bg-primary-200" />
            <button type="button" tabIndex={-1} className="px-4 py-2 rounded-lg bg-primary-500 text-white text-xs font-semibold">Download PDF</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
const TABS = [
  { id: 'students', label: 'Students', icon: HiOutlineUsers },
  { id: 'drives', label: 'Drives', icon: HiOutlineBriefcase },
  { id: 'branding', label: 'Branding', icon: HiOutlineColorSwatch },
];

export default function TpoDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [tab, setTab] = useState('students');
  return (
    <div className="min-h-screen bg-surface-50">
      <AppNav />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary-600">Placement cell</p>
        <h1 className="text-2xl font-bold text-surface-900">{user?.college || 'Your college'}</h1>
        <div className="flex gap-1 p-1 bg-white border border-surface-200 rounded-xl my-6 w-full sm:w-fit" role="tablist">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === id ? 'bg-primary-500 text-white shadow' : 'text-surface-600 hover:bg-surface-100'}`}>
              <Icon /> {label}
            </button>
          ))}
        </div>
        <div role="tabpanel">
          {tab === 'students' && <StudentsTab />}
          {tab === 'drives' && <DrivesTab />}
          {tab === 'branding' && <BrandingTab />}
        </div>
      </main>
    </div>
  );
}
