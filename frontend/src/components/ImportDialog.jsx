import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { HiOutlineUpload, HiOutlineDocumentText, HiOutlineCheckCircle } from 'react-icons/hi';
import Modal from './ui/Modal';
import Spinner from './ui/Spinner';
import { aiAPI, resumeAPI, errorMessage } from '../services/api';
import { normalizeResume, emptyResume, mergeImported, IMPORT_SECTIONS } from '../utils/resumeData';
import useResumeStore from '../store/resumeStore';

const LABELS = {
  personalInfo: 'Contact details', summary: 'Summary', education: 'Education', experience: 'Experience',
  projects: 'Projects', skills: 'Skills', certifications: 'Certifications', achievements: 'Achievements',
  languages: 'Languages', hobbies: 'Hobbies',
};

// What was found in each section, for the review step
function preview(data, key) {
  const v = data[key];
  switch (key) {
    case 'personalInfo': return [v?.fullName, v?.email, v?.phone, v?.linkedin, v?.github].filter(Boolean).join(' · ');
    case 'summary': return v ? `${v.slice(0, 140)}${v.length > 140 ? '…' : ''}` : '';
    case 'education': return (v || []).map((e) => [e.degree, e.institution, e.score].filter(Boolean).join(', ')).join(' | ');
    case 'experience': return (v || []).map((e) => [e.role, e.company].filter(Boolean).join(' at ')).join(' | ');
    case 'projects': return (v || []).map((p) => p.title).join(', ');
    case 'certifications': return (v || []).map((c) => c.name).join(', ');
    case 'achievements': return (v || []).map((a) => a.title).join(', ');
    default: return Array.isArray(v) ? v.join(', ') : v || '';
  }
}

// Import an old PDF resume. Step 1 upload → AI maps it; step 2 the student reviews
// and picks sections and a target; only then is anything saved (fill-empty merge).
export default function ImportDialog({ open, onClose }) {
  const resumes = useResumeStore((s) => s.resumes);
  const fetchResumes = useResumeStore((s) => s.fetchResumes);
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState(null);
  const [fileName, setFileName] = useState('');
  const [sections, setSections] = useState(IMPORT_SECTIONS);
  const [target, setTarget] = useState('new');

  const reset = () => { setData(null); setFileName(''); setSections(IMPORT_SECTIONS); setTarget('new'); setBusy(false); };
  const close = () => { if (!busy) { reset(); onClose(); } };

  const onFile = async (file) => {
    if (!file) return;
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) { toast.error('Please choose a PDF file'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('That PDF is over 5 MB'); return; }
    setBusy(true);
    setFileName(file.name);
    try {
      const res = await aiAPI.importPdf(file);
      const d = res.data.data;
      setData(d);
      setSections(IMPORT_SECTIONS.filter((k) => preview(d, k)));
      if (res.data.provider === 'fallback') toast('The service was busy, so only basic details were picked up. You can try again in a minute.', { duration: 5000 });
    } catch (err) {
      toast.error(await errorMessage(err, 'Could not read that PDF'));
      setFileName('');
    }
    setBusy(false);
  };

  const confirm = async () => {
    setBusy(true);
    try {
      let id;
      if (target === 'new') {
        const created = await resumeAPI.create({ title: `Imported: ${data.personalInfo?.fullName || fileName.replace(/\.pdf$/i, '')}`.slice(0, 120) });
        const { next } = mergeImported(emptyResume(), data, sections);
        await resumeAPI.update(created.data.resume.id, pickContent(next));
        id = created.data.resume.id;
      } else {
        const current = normalizeResume((await resumeAPI.get(target)).data.resume);
        const { next, changes } = mergeImported(current, data, sections);
        await resumeAPI.update(target, pickContent(next));
        id = target;
        toast.success(changes.length ? `Added: ${changes.map((c) => c.split(' (')[0]).join(', ')}` : 'Nothing new to add. Your resume already had all of it.');
      }
      fetchResumes();
      reset();
      onClose();
      toast.success('Import saved. Review it in the builder.');
      navigate(`/builder/${id}`);
    } catch (err) {
      toast.error(await errorMessage(err, 'Could not save the import'));
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Import your old resume"
      size="lg"
      footer={data && (
        <>
          <button type="button" onClick={reset} disabled={busy} className="px-4 py-2 rounded-lg text-sm font-medium text-surface-600 hover:bg-surface-100">Choose another file</button>
          <button type="button" onClick={confirm} disabled={busy || !sections.length} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-60">
            {busy && <Spinner />} {target === 'new' ? 'Create resume' : 'Merge into resume'}
          </button>
        </>
      )}
    >
      {!data ? (
        <div>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files?.[0]); }}
            className="w-full rounded-2xl border-2 border-dashed border-surface-300 hover:border-primary-400 hover:bg-primary-50/40 transition-colors p-8 flex flex-col items-center gap-2 text-center"
          >
            {busy ? (
              <>
                <Spinner className="h-8 w-8 text-primary-500" />
                <span className="text-sm font-medium text-surface-700">Reading {fileName}…</span>
                <span className="text-xs text-surface-400">Sorting it into sections. This takes a few seconds.</span>
              </>
            ) : (
              <>
                <HiOutlineUpload className="text-3xl text-primary-500" />
                <span className="text-sm font-semibold text-surface-800">Choose a PDF or drop it here</span>
                <span className="text-xs text-surface-400">Text PDFs from Word / Google Docs work best · max 5 MB</span>
              </>
            )}
          </button>
          <input ref={fileRef} type="file" accept="application/pdf,.pdf" className="hidden" aria-label="Resume PDF file" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
          <p className="text-xs text-surface-500 mt-3">You'll review everything before it's saved. Nothing you've already written is replaced.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="flex items-center gap-2 text-sm text-surface-700">
            <HiOutlineDocumentText className="text-primary-500" /> Found in <strong className="truncate">{fileName}</strong>. Untick anything you don't want:
          </p>
          <ul className="space-y-1.5">
            {IMPORT_SECTIONS.filter((k) => preview(data, k)).map((k) => (
              <li key={k}>
                <label className="flex items-start gap-3 rounded-xl border border-surface-200 p-3 cursor-pointer hover:bg-surface-50">
                  <input
                    type="checkbox"
                    checked={sections.includes(k)}
                    onChange={(e) => setSections((s) => (e.target.checked ? [...s, k] : s.filter((x) => x !== k)))}
                    className="mt-0.5 h-4 w-4 rounded border-surface-300 text-primary-500"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-surface-800">{LABELS[k]}</span>
                    <span className="block text-xs text-surface-500 break-words">{preview(data, k)}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div>
            <label htmlFor="import-target" className="block text-xs font-medium text-surface-500 mb-1">Save to</label>
            <select id="import-target" value={target} onChange={(e) => setTarget(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-surface-200 text-sm bg-white">
              <option value="new">A new resume</option>
              {resumes.map((r) => <option key={r.id} value={r.id}>Merge into “{r.title}” (fills empty parts only)</option>)}
            </select>
          </div>
          <p className="flex items-start gap-1.5 text-xs text-surface-500">
            <HiOutlineCheckCircle className="text-emerald-500 mt-0.5 shrink-0" /> Merging only fills gaps and adds new entries. Nothing you've written is overwritten.
          </p>
        </div>
      )}
    </Modal>
  );
}

const CONTENT = ['personalInfo', 'summary', 'education', 'experience', 'projects', 'skills', 'certifications', 'achievements', 'languages', 'hobbies'];
const pickContent = (r) => Object.fromEntries(CONTENT.map((k) => [k, r[k]]));
