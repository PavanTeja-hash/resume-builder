import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { HiOutlineDownload, HiOutlineLockClosed } from 'react-icons/hi';
import A4Frame from '../components/builder/A4Frame';
import { Skeleton } from '../components/ui/Skeleton';
import { publicAPI } from '../services/api';

// Public, read-only resume at /r/:slug (no login).
export default function PublicResumePage() {
  const { slug } = useParams();
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    // Shared resumes contain phone numbers: ask search engines not to index them
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  useEffect(() => {
    publicAPI.resume(slug)
      .then((r) => { setState({ html: r.data.html, name: r.data.name }); document.title = `${r.data.name} — Resume`; })
      .catch((err) => setState({ error: err.response?.status === 404 ? 'private' : 'error' }));
  }, [slug]);

  return (
    <div className="h-screen flex flex-col bg-surface-100">
      <header className="bg-white border-b border-surface-200 shrink-0">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <p className="font-semibold text-surface-900 truncate">{state.name ? `${state.name}'s resume` : 'Resume'}</p>
          <div className="flex items-center gap-2 shrink-0">
            {state.html && (
              <a href={publicAPI.pdfUrl(slug)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-primary-500 text-white hover:bg-primary-600">
                <HiOutlineDownload /> <span>PDF</span>
              </a>
            )}
            <Link to="/" className="hidden sm:inline px-3 py-1.5 rounded-lg text-sm font-medium text-primary-600 hover:bg-primary-50">Make your own — free</Link>
          </div>
        </div>
      </header>
      <main className="flex-1 min-h-0 p-3 sm:p-6">
        {state.loading ? (
          <div className="h-full max-w-[800px] mx-auto" role="status" aria-label="Loading resume"><Skeleton className="h-full w-full" /></div>
        ) : state.error ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6">
            <HiOutlineLockClosed className="text-4xl text-surface-400 mb-3" />
            <h1 className="text-lg font-semibold text-surface-800">{state.error === 'private' ? 'This resume is private' : 'Could not load this resume'}</h1>
            <p className="text-sm text-surface-500 mt-1">
              {state.error === 'private' ? 'The owner turned the link off, or it never existed.' : 'Please try again in a moment.'}
            </p>
            <Link to="/" className="mt-5 px-5 py-2.5 rounded-xl text-sm font-semibold bg-primary-500 text-white">Build your own resume</Link>
          </div>
        ) : (
          <A4Frame html={state.html} title={`${state.name} resume`} fit="contain" className="h-full" pageClassName="shadow-xl ring-1 ring-surface-200" />
        )}
      </main>
    </div>
  );
}
