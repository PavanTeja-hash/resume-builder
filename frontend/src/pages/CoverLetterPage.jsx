import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { HiOutlineArrowLeft, HiOutlineDownload, HiOutlineCheck } from 'react-icons/hi';
import AppNav from '../components/AppNav';
import Spinner from '../components/ui/Spinner';
import { Skeleton } from '../components/ui/Skeleton';
import { resumeAPI, aiAPI, pdfAPI, errorMessage, saveBlob } from '../services/api';

const inputCls = 'w-full px-3.5 py-2.5 rounded-lg border border-surface-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none text-base sm:text-sm bg-white';

export default function CoverLetterPage() {
  const { id } = useParams();
  const [resume, setResume] = useState(null);
  const [error, setError] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [jd, setJd] = useState(() => { try { return localStorage.getItem(`jd:${id}`) || ''; } catch { return ''; } });
  const [letter, setLetter] = useState('');
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [saved, setSaved] = useState(true);
  const loadedLetter = useRef(null);

  useEffect(() => {
    resumeAPI.get(id)
      .then((r) => {
        setResume(r.data.resume);
        setRole(r.data.resume.selectedRole || '');
        setLetter(r.data.resume.coverLetter || '');
        loadedLetter.current = r.data.resume.coverLetter || '';
      })
      .catch(() => setError('We could not open this resume.'));
  }, [id]);

  // Autosave the letter with the resume, 1.5s after the last edit
  useEffect(() => {
    if (loadedLetter.current === null || letter === loadedLetter.current) return undefined;
    setSaved(false);
    const t = setTimeout(() => {
      resumeAPI.update(id, { coverLetter: letter })
        .then(() => { loadedLetter.current = letter; setSaved(true); })
        .catch(() => toast.error('Could not save the letter. Check your connection.'));
    }, 1500);
    return () => clearTimeout(t);
  }, [letter, id]);

  const generate = async () => {
    if (letter.trim() && !window.confirm('Replace the current letter with a new draft?')) return;
    setBusy(true);
    try {
      const res = await aiAPI.coverLetter({ resumeId: id, jd, company, role });
      setLetter(res.data.letter);
      toast.success(res.data.provider === 'fallback' ? 'Here is a simple draft to edit. Try again in a minute for a fuller one.' : 'Draft ready. Edit anything you like.');
    } catch (err) {
      toast.error(await errorMessage(err, 'Could not write the letter'));
    }
    setBusy(false);
  };

  const download = async () => {
    if (letter.trim().length < 20) { toast.error('Write or generate the letter first'); return; }
    setDownloading(true);
    try {
      const res = await pdfAPI.coverLetter({ letter, resumeId: id, company });
      const name = (resume?.personalInfo?.fullName || 'Cover').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_') || 'Cover';
      saveBlob(new Blob([res.data], { type: 'application/pdf' }), `${name}_Cover_Letter.pdf`);
      toast.success('Cover letter downloaded');
    } catch (err) {
      toast.error(await errorMessage(err, 'Download failed'));
    }
    setDownloading(false);
  };

  return (
    <div className="min-h-screen bg-surface-50">
      <AppNav />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <Link to={`/builder/${id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-surface-600 hover:text-primary-700 mb-5">
          <HiOutlineArrowLeft /> Back to resume
        </Link>
        <h1 className="text-3xl sm:text-4xl text-surface-900">Cover letter</h1>
        <p className="text-base text-surface-600 mt-2 mb-8">Written from your resume, using only your real projects and skills. Edit it freely, then download it as a PDF.</p>

        {error ? (
          <p className="text-red-600 text-sm">{error} <Link to="/dashboard" className="underline">Back to dashboard</Link></p>
        ) : !resume ? (
          <div className="grid lg:grid-cols-[340px_1fr] gap-6" role="status" aria-label="Loading">
            <Skeleton className="h-72 w-full" /><Skeleton className="h-[28rem] w-full" />
          </div>
        ) : (
          <div className="grid lg:grid-cols-[340px_1fr] gap-6 items-start">
            <section className="bg-white rounded-2xl border border-surface-200 p-5 space-y-4 lg:sticky lg:top-24" aria-label="Job details">
              <div>
                <label htmlFor="cl-company" className="block text-sm font-medium text-surface-700 mb-1.5">Company</label>
                <input id="cl-company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Infosys" className={inputCls} />
              </div>
              <div>
                <label htmlFor="cl-role" className="block text-sm font-medium text-surface-700 mb-1.5">Role</label>
                <input id="cl-role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Systems Engineer" className={inputCls} />
              </div>
              <div>
                <label htmlFor="cl-jd" className="block text-sm font-medium text-surface-700 mb-1.5">Job description <span className="font-normal">(optional, makes it specific)</span></label>
                <textarea id="cl-jd" value={jd} onChange={(e) => setJd(e.target.value)} rows={6} placeholder="Paste the job description…" className={`${inputCls} resize-y`} />
              </div>
              <button
                type="button"
                onClick={generate}
                disabled={busy}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-primary-600 hover:bg-primary-700 transition-colors text-white disabled:opacity-60"
              >
                {busy && <Spinner />} {busy ? 'Writing your letter…' : letter ? 'Write a new draft' : 'Write my cover letter'}
              </button>
            </section>

            <section className="bg-white rounded-2xl border border-surface-200 shadow-sm" aria-label="Letter">
              <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-surface-100">
                <span className="text-sm text-surface-500 flex items-center gap-1" aria-live="polite">
                  {saved ? <><HiOutlineCheck /> Saved</> : 'Saving…'} · {letter.trim() ? letter.trim().split(/\s+/).length : 0} words
                </span>
                <button
                  type="button"
                  onClick={download}
                  disabled={downloading || !letter.trim()}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-primary-600 text-white hover:bg-primary-700 transition-colors disabled:opacity-50"
                >
                  {downloading ? <Spinner className="h-3.5 w-3.5" /> : <HiOutlineDownload />} Download PDF
                </button>
              </div>
              {busy && !letter ? (
                <div className="p-6 space-y-3" role="status" aria-label="Writing">
                  {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className={`h-3 ${i % 3 === 2 ? 'w-2/3' : 'w-full'}`} />)}
                </div>
              ) : (
                <textarea
                  aria-label="Cover letter text"
                  value={letter}
                  onChange={(e) => setLetter(e.target.value)}
                  readOnly={busy}
                  placeholder="Click “Write my cover letter”, or start typing your own…"
                  className={`w-full min-h-[28rem] p-5 sm:p-8 text-[15px] leading-relaxed font-serif text-surface-800 outline-none resize-y rounded-b-2xl ${busy ? 'opacity-50' : ''}`}
                />
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
