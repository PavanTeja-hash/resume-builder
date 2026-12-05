import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiOutlineCheck, HiOutlineTemplate, HiOutlineX, HiOutlineArrowsExpand } from 'react-icons/hi';
import { templateAPI, pdfAPI } from '../../services/api';
import useResumeStore from '../../store/resumeStore';
import A4Frame from './A4Frame';
import Spinner from '../ui/Spinner';

function PreviewModal({ template, isSelected, onSelect, onClose }) {
  const resume = useResumeStore((s) => s.currentResume);
  const [mode, setMode] = useState('sample');
  const [html, setHtml] = useState({ sample: '', mine: '' });
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    templateAPI.sample(template.id).then((res) => setHtml((h) => ({ ...h, sample: res.data.html }))).catch(() => {});
    if (resume) {
      pdfAPI.preview({ ...resume, templateId: template.id })
        .then((res) => setHtml((h) => ({ ...h, mine: res.data.html })))
        .catch(() => {});
    }
  }, [template.id, resume]);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-surface-900/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${template.name} template preview`}
    >
      <motion.div
        initial={{ scale: 0.96, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 10 }}
        className="bg-surface-100 rounded-2xl shadow-2xl flex flex-col max-h-full"
        style={{ width: 'min(820px, calc((100vh - 150px) / 1.4142 + 26px), 100%)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-surface-200 bg-white rounded-t-2xl">
          <div className="min-w-0">
            <p className="font-semibold text-surface-900 text-sm">{template.name}</p>
            <p className="text-xs text-surface-500 truncate">{template.description}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex rounded-lg bg-surface-100 p-0.5 text-xs font-medium">
              {[['sample', 'Sample'], ['mine', 'My resume']].map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setMode(k)}
                  aria-pressed={mode === k}
                  className={`px-2.5 py-1 rounded-md ${mode === k ? 'bg-white shadow text-surface-900' : 'text-surface-500'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => { onSelect(template.id); onClose(); }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary-500 text-white hover:bg-primary-600"
            >
              {isSelected ? 'Selected ✓' : 'Use this template'}
            </button>
            <button ref={closeRef} type="button" onClick={onClose} aria-label="Close preview" className="p-1.5 rounded-lg text-surface-500 hover:bg-surface-100">
              <HiOutlineX />
            </button>
          </div>
        </div>
        <div className="p-3 overflow-y-auto">
          {html[mode] ? (
            <A4Frame html={html[mode]} title={`${template.name} ${mode === 'sample' ? 'sample' : 'with your data'}`} className="rounded shadow" />
          ) : (
            <div className="aspect-[210/297] flex items-center justify-center bg-white rounded"><Spinner className="h-8 w-8 text-primary-500" /></div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

function TemplateCard({ template, html, isSelected, onOpen }) {
  return (
    <motion.button
      type="button"
      whileHover={{ y: -3 }}
      onClick={onOpen}
      aria-label={`Preview ${template.name} template`}
      className={`group relative rounded-xl overflow-hidden border-2 transition-all text-left bg-white ${
        isSelected ? 'border-primary-500 shadow-lg shadow-primary-500/20' : 'border-surface-200 hover:border-primary-300 hover:shadow-md'
      }`}
    >
      {html ? (
        <A4Frame html={html} title={`${template.name} thumbnail`} />
      ) : (
        <div className="aspect-[210/297] flex items-center justify-center"><Spinner className="h-5 w-5 text-surface-300" /></div>
      )}
      <div className="absolute inset-0 flex items-center justify-center bg-surface-900/0 group-hover:bg-surface-900/30 transition-colors">
        <span className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-xs font-semibold text-surface-800 shadow">
          <HiOutlineArrowsExpand /> Full preview
        </span>
      </div>
      {isSelected && (
        <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-primary-500 flex items-center justify-center shadow">
          <HiOutlineCheck className="text-white text-sm" />
        </div>
      )}
      <div className="px-3 py-2 bg-surface-50 border-t border-surface-100 relative">
        <p className="text-xs font-semibold text-surface-800 truncate">{template.name}</p>
        <p className="text-[10px] text-surface-400 truncate">{(template.tags || []).join(' · ') || template.description}</p>
      </div>
    </motion.button>
  );
}

export default function TemplatePicker({ selectedTemplate, onSelect }) {
  const [templates, setTemplates] = useState([]);
  const [samples, setSamples] = useState({});
  const [open, setOpen] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    templateAPI.getTemplates()
      .then((res) => {
        const list = res.data.templates || [];
        setTemplates(list);
        list.forEach((t) => {
          templateAPI.sample(t.id)
            .then((r) => setSamples((s) => ({ ...s, [t.id]: r.data.html })))
            .catch(() => {});
        });
      })
      .catch(() => setError('Could not load templates. Is the server running?'));
  }, []);

  return (
    <div>
      <label className="block text-sm font-semibold text-surface-700 mb-1">
        <HiOutlineTemplate className="inline mr-1.5 text-primary-500" />
        Choose a Template
      </label>
      <p className="text-xs text-surface-400 mb-4">Click any template to see a full-size sample — and how it looks with your own details.</p>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {templates.map((t) => (
          <TemplateCard key={t.id} template={t} html={samples[t.id]} isSelected={selectedTemplate === t.id} onOpen={() => setOpen(t)} />
        ))}
      </div>
      <AnimatePresence>
        {open && (
          <PreviewModal
            template={open}
            isSelected={selectedTemplate === open.id}
            onSelect={onSelect}
            onClose={() => setOpen(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
