import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { HiOutlineSparkles } from 'react-icons/hi';
import Modal from '../ui/Modal';
import Spinner from '../ui/Spinner';
import { resumeAPI, errorMessage } from '../../services/api';
import useResumeStore from '../../store/resumeStore';

const inputCls = 'w-full px-3 py-2 rounded-lg border border-surface-200 focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none text-sm';

// "Tailor my resume": a NEW copy reworded for one job. The original is never edited.
export default function TailorDialog({ open, onClose, jd }) {
  const resume = useResumeStore((s) => s.currentResume);
  const saveResume = useResumeStore((s) => s.saveResume);
  const navigate = useNavigate();
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!company.trim()) { toast.error('Enter the company name — it goes in the new copy\'s title'); return; }
    setBusy(true);
    try {
      // Tailor what's on screen: save pending edits first
      if (useResumeStore.getState().dirty) await saveResume();
      const res = await resumeAPI.tailor(resume.id, { jd, company: company.trim(), role: role.trim() || resume.selectedRole || '' });
      toast.success(`Tailored copy created: "${res.data.resume.title}" — your original is unchanged`, { duration: 5000 });
      onClose();
      navigate(`/builder/${res.data.resume.id}`);
    } catch (err) {
      toast.error(await errorMessage(err, 'Could not tailor the resume. Please try again.'));
    }
    setBusy(false);
  };

  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title="Tailor my resume to this job"
      footer={(
        <>
          <button type="button" onClick={onClose} disabled={busy} className="px-4 py-2 rounded-lg text-sm font-medium text-surface-600 hover:bg-surface-100">Cancel</button>
          <button type="button" onClick={run} disabled={busy} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-primary-500 text-white hover:bg-primary-600 disabled:opacity-60">
            {busy ? <Spinner /> : <HiOutlineSparkles />} {busy ? 'Tailoring…' : 'Create tailored copy'}
          </button>
        </>
      )}
    >
      <div className="space-y-3 text-sm">
        <p className="text-surface-600">
          AI rewrites your summary and bullet points to use this job's wording. It works on a <strong>new copy</strong> —
          your original resume stays exactly as it is — and it never adds skills you haven't listed.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="tailor-company" className="block text-xs font-medium text-surface-500 mb-1">Company *</label>
            <input id="tailor-company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Infosys" className={inputCls} />
          </div>
          <div>
            <label htmlFor="tailor-role" className="block text-xs font-medium text-surface-500 mb-1">Role</label>
            <input id="tailor-role" value={role} onChange={(e) => setRole(e.target.value)} placeholder={resume?.selectedRole || 'Systems Engineer'} className={inputCls} />
          </div>
        </div>
        <p className="text-xs text-surface-400">Using the job description you pasted ({jd.trim().split(/\s+/).length} words).</p>
      </div>
    </Modal>
  );
}
