import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { HiOutlineDownload, HiOutlineRefresh, HiOutlineEye, HiOutlineExclamation, HiOutlineX } from 'react-icons/hi';
import { pdfAPI } from '../../services/api';
import { downloadResumePdf } from '../../utils/downloadPdf';
import A4Frame from './A4Frame';
import Spinner from '../ui/Spinner';

// Live, whole-page A4 preview. The page is scaled to fit the panel's width and
// height, so every section (down to hobbies) is visible without scrolling.
//   beforeDownload: async () => void   — e.g. save pending edits first
//   onDownloaded:   () => void         — called after a clean PDF download
//   onClose:        () => void         — shows a close button (mobile overlay)
export default function ResumePreview({ resumeData, beforeDownload, onDownloaded, onClose }) {
  const [html, setHtml] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [fit, setFit] = useState(null);
  const requestId = useRef(0);

  const loadPreview = useCallback(async (data) => {
    const id = ++requestId.current;
    setLoading(true);
    try {
      const res = await pdfAPI.preview(data);
      if (id === requestId.current) { setHtml(res.data.html); setError(''); }
    } catch (err) {
      if (id === requestId.current) setError(err.response?.data?.error || 'Could not load preview');
    }
    if (id === requestId.current) setLoading(false);
  }, []);

  // Debounced live preview: re-renders after every edit in any section
  useEffect(() => {
    if (!resumeData) return undefined;
    const timer = setTimeout(() => loadPreview(resumeData), 500);
    return () => clearTimeout(timer);
  }, [resumeData, loadPreview]);

  const handleDownload = async () => {
    setDownloading(true);
    let downloaded = false;
    try {
      await beforeDownload?.();
      const out = await downloadResumePdf(resumeData);
      if (out.printed) toast('Choose "Save as PDF" in the print dialog', { icon: '🖨️' });
      else if (out.overflow) toast.error('Downloaded, but some content was cut off — shorten a few points to fit one page.', { duration: 6000 });
      else { toast.success('PDF downloaded! Your resume is saved in My Resumes.'); downloaded = true; }
    } catch (err) {
      toast.error(err.message);
    }
    setDownloading(false);
    if (downloaded) onDownloaded?.();
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center justify-between mb-2 gap-2 shrink-0">
        <h3 className="text-sm font-semibold text-surface-700 flex items-center gap-1.5 min-w-0 whitespace-nowrap">
          <HiOutlineEye className="text-primary-500 shrink-0" /> Live Preview
          <span className={`text-xs font-normal text-surface-400 items-center gap-1 ${loading && html ? "flex" : "hidden sm:flex"}`} aria-live="polite">
            {loading && html ? <><Spinner className="h-3 w-3" /> Updating…</> : 'A4 · 1 page'}
          </span>
        </h3>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => loadPreview(resumeData)}
            disabled={loading}
            aria-label="Refresh preview"
            title="Refresh preview"
            className="p-2 rounded-lg text-xs font-medium bg-surface-100 text-surface-600 hover:bg-surface-200 transition-colors"
          >
            <HiOutlineRefresh className={loading ? 'animate-spin' : ''} />
          </button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={handleDownload}
            disabled={downloading || !html}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium bg-primary-500 text-white hover:bg-primary-600 transition-colors shadow-md shadow-primary-500/20 disabled:opacity-50"
          >
            {downloading ? <Spinner className="h-3.5 w-3.5" /> : <HiOutlineDownload />}
            {downloading ? 'Preparing…' : 'Download PDF'}
          </motion.button>
          {onClose && (
            <button type="button" onClick={onClose} aria-label="Close preview" className="p-2 rounded-lg text-surface-500 hover:bg-surface-200">
              <HiOutlineX />
            </button>
          )}
        </div>
      </div>

      {error && html && (
        <div className="mb-2 shrink-0 flex items-center justify-between gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs text-amber-800" role="status">
          <span className="flex items-center gap-1.5"><HiOutlineExclamation className="shrink-0" /> Preview couldn't refresh — showing your last version.</span>
          <button type="button" onClick={() => loadPreview(resumeData)} className="font-semibold shrink-0">Retry</button>
        </div>
      )}

      {fit && (fit.overflow ? (
        <div className="mb-2 shrink-0 flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-1.5 text-xs text-red-700" role="status">
          <HiOutlineExclamation className="text-base shrink-0" />
          Too much content for one page even at the smallest readable size. Remove or shorten a few bullet points — anything past the bottom edge will be cut off.
        </div>
      ) : fit.scale < 0.999 ? (
        <p className="mb-2 shrink-0 text-xs text-surface-500" role="status">
          Text auto-scaled to {Math.round(fit.scale * 100)}% so everything fits on one A4 page.
          {fit.scale < 0.8 && ' Consider trimming a little for easier reading.'}
        </p>
      ) : null)}

      <div className="relative flex-1 min-h-0">
        {loading && !html && (
          <div className="absolute inset-0 z-10 flex items-center justify-center">
            <Spinner className="h-8 w-8 text-primary-500" />
          </div>
        )}
        {error && !html ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6 text-surface-500 bg-white rounded-lg">
            <HiOutlineExclamation className="text-3xl mb-2 text-red-400" />
            <p className="text-sm font-medium">{error}</p>
            <button type="button" onClick={() => loadPreview(resumeData)} className="mt-3 text-xs font-medium text-primary-600">Try again</button>
          </div>
        ) : (
          <A4Frame
            html={html}
            title="Resume preview"
            onFit={setFit}
            fit="contain"
            className="absolute inset-0"
            pageClassName="rounded-sm shadow-lg ring-1 ring-surface-200"
          />
        )}
      </div>
    </div>
  );
}
