import { useState } from 'react';
import toast from 'react-hot-toast';
import { HiOutlineClipboardCopy, HiOutlineExternalLink, HiOutlineLockClosed, HiOutlineGlobeAlt } from 'react-icons/hi';
import { FaWhatsapp } from 'react-icons/fa';
import Modal from '../ui/Modal';
import Spinner from '../ui/Spinner';
import { resumeAPI, errorMessage } from '../../services/api';
import useResumeStore from '../../store/resumeStore';

// Public read-only link (/r/:slug): on/off toggle, copy, WhatsApp share
export default function ShareDialog({ open, onClose }) {
  const resume = useResumeStore((s) => s.currentResume);
  const [busy, setBusy] = useState(false);
  const isPublic = !!resume?.isPublic;
  const link = resume?.shareSlug ? `${window.location.origin}/r/${resume.shareSlug}` : '';

  const toggle = async () => {
    setBusy(true);
    try {
      const res = await resumeAPI.share(resume.id, !isPublic);
      // Not resume content, so don't mark the draft dirty
      useResumeStore.setState((s) => ({ currentResume: { ...s.currentResume, isPublic: res.data.isPublic, shareSlug: res.data.shareSlug } }));
      toast.success(res.data.isPublic ? 'Link is on — anyone with it can view your resume' : 'Link turned off — it no longer works');
    } catch (err) {
      toast.error(await errorMessage(err, 'Could not update sharing'));
    }
    setBusy(false);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Link copied');
    } catch {
      toast.error('Could not copy — select the link and copy it manually');
    }
  };

  const name = resume?.personalInfo?.fullName?.split(' ')[0] || 'my';
  const waText = encodeURIComponent(`Hi! Here is ${name === 'my' ? 'my' : `${name}'s`} resume: ${link}`);

  return (
    <Modal open={open} onClose={onClose} title="Share your resume">
      <div className="space-y-4 text-sm">
        <div className="flex items-start justify-between gap-4 rounded-xl border border-surface-200 p-3">
          <div className="flex gap-3">
            <span className={`mt-0.5 w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${isPublic ? 'bg-emerald-50 text-emerald-600' : 'bg-surface-100 text-surface-500'}`}>
              {isPublic ? <HiOutlineGlobeAlt /> : <HiOutlineLockClosed />}
            </span>
            <div>
              <p className="font-semibold text-surface-800">{isPublic ? 'Public link is on' : 'Private'}</p>
              <p className="text-xs text-surface-500">
                {isPublic ? 'Anyone with the link can view (not edit). Search engines are asked not to list it.' : 'Only you can see this resume.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isPublic}
            aria-label="Public link"
            onClick={toggle}
            disabled={busy}
            className={`relative shrink-0 w-12 h-7 rounded-full transition-colors ${isPublic ? 'bg-emerald-500' : 'bg-surface-300'} disabled:opacity-60`}
          >
            <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform flex items-center justify-center ${isPublic ? 'translate-x-5' : ''}`}>
              {busy && <Spinner className="h-3 w-3 text-surface-400" />}
            </span>
          </button>
        </div>

        {isPublic && link && (
          <>
            <div className="flex gap-2">
              <input readOnly value={link} aria-label="Share link" onFocus={(e) => e.target.select()} className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-surface-200 bg-surface-50 text-sm text-surface-700" />
              <button type="button" onClick={copy} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-primary-500 text-white hover:bg-primary-600 shrink-0">
                <HiOutlineClipboardCopy /> Copy
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <a
                href={`https://wa.me/?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-semibold bg-[#25D366] text-white hover:brightness-95"
              >
                <FaWhatsapp className="text-lg" /> Share on WhatsApp
              </a>
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium bg-surface-100 text-surface-700 hover:bg-surface-200"
              >
                <HiOutlineExternalLink /> Open link
              </a>
            </div>
            <p className="text-xs text-surface-400">The link always shows your latest saved version. Turn it off any time.</p>
          </>
        )}
      </div>
    </Modal>
  );
}
