import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiOutlinePlus, HiOutlineTrash, HiOutlineChevronDown, HiOutlineChevronUp } from 'react-icons/hi';
import ProjectAssist from './ProjectAssist';
import AIPolishTextarea from '../ui/AIPolishTextarea';

const DEGREE_GROUPS = [
  { label: 'School', options: ['10th Standard', '12th Standard'] },
  { label: 'Diploma', options: ['Diploma'] },
  { label: 'Undergraduate', options: ['B.Tech', 'B.E.', 'B.Sc', 'B.Com', 'B.A.', 'BCA', 'BBA', 'B.Pharm', 'B.Arch', 'B.Des', 'MBBS', 'LLB'] },
  { label: 'Postgraduate', options: ['M.Tech', 'M.E.', 'M.Sc', 'M.Com', 'M.A.', 'MCA', 'MBA', 'Ph.D'] },
];
const ALL_DEGREES = DEGREE_GROUPS.flatMap((g) => g.options);
const isSchool = (degree) => /10th|12th/i.test(degree || '');

const inputCls = 'w-full px-3.5 py-2.5 rounded-lg border border-surface-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none text-base sm:text-sm bg-white disabled:bg-surface-100 disabled:text-surface-400';

function DegreeSelect({ id, value, onChange }) {
  const known = !value || ALL_DEGREES.includes(value);
  const [custom, setCustom] = useState(!known);
  return (
    <div className="space-y-2">
      <select
        id={id}
        value={custom ? '__other' : value || ''}
        onChange={(e) => {
          if (e.target.value === '__other') { setCustom(true); onChange(''); }
          else { setCustom(false); onChange(e.target.value); }
        }}
        className={inputCls}
      >
        <option value="">Select degree / level…</option>
        {DEGREE_GROUPS.map((g) => (
          <optgroup key={g.label} label={g.label}>
            {g.options.map((o) => <option key={o} value={o}>{o}</option>)}
          </optgroup>
        ))}
        <option value="__other">Other (type it)</option>
      </select>
      {custom && (
        <input
          type="text"
          autoFocus
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="e.g. B.Voc, Integrated M.Sc"
          aria-label="Degree name"
          className={inputCls}
        />
      )}
    </div>
  );
}

function EntryCard({ section, entry, index, fields, onChange, onRemove }) {
  const [expanded, setExpanded] = useState(true);

  const set = (patch) => onChange(index, { ...entry, ...patch });

  const heading = entry[fields[0]?.key] || entry[fields[1]?.key] || `Entry ${index + 1}`;

  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="border border-surface-200 rounded-xl p-4 bg-white">
      <div className="flex items-center justify-between mb-3">
        <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} className="flex items-center gap-2 text-sm font-medium text-surface-700 min-w-0">
          {expanded ? <HiOutlineChevronUp /> : <HiOutlineChevronDown />}
          <span className="truncate">{heading}</span>
        </button>
        <button type="button" onClick={() => onRemove(index)} aria-label={`Delete ${heading}`} className="p-1.5 rounded-lg text-surface-400 hover:text-red-500 hover:bg-red-50 transition-colors">
          <HiOutlineTrash />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-0.5">
              {fields.map((f) => {
                if (f.showIf && !f.showIf(entry)) return null;
                const id = `${section}-${index}-${f.key}`;
                const label = typeof f.label === 'function' ? f.label(entry) : f.label;
                const placeholder = typeof f.placeholder === 'function' ? f.placeholder(entry) : f.placeholder;
                const disabled = f.disabledIf?.(entry);

                if (f.type === 'checkbox') {
                  return (
                    <label key={f.key} htmlFor={id} className="md:col-span-2 flex items-center gap-2 text-sm text-surface-600 cursor-pointer select-none">
                      <input
                        id={id}
                        type="checkbox"
                        checked={!!entry[f.key]}
                        onChange={(e) => set({ [f.key]: e.target.checked, ...(e.target.checked ? { endDate: '' } : {}) })}
                        className="h-4 w-4 rounded border-surface-300 text-primary-500 focus:ring-primary-300"
                      />
                      {label}
                    </label>
                  );
                }

                return (
                  <div key={f.key} className={f.fullWidth ? 'md:col-span-2' : ''}>
                    <label htmlFor={id} className="block text-xs font-medium text-surface-500 mb-1">{label}</label>
                    {f.type === 'degree' ? (
                      <DegreeSelect
                        id={id}
                        value={entry.degree}
                        onChange={(degree) => set({
                          degree,
                          ...(isSchool(degree) && !entry.score ? { scoreType: 'Percentage' } : {}),
                        })}
                      />
                    ) : f.type === 'select' ? (
                      <select id={id} value={entry[f.key] || f.options[0]} onChange={(e) => set({ [f.key]: e.target.value })} className={inputCls}>
                        {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : f.type === 'textarea' ? (
                      <>
                        {f.enhanceable ? (
                          <AIPolishTextarea
                            id={id}
                            value={entry[f.key] || ''}
                            onChange={(v) => set({ [f.key]: v })}
                            kind={f.enhanceable === true ? 'bullets' : f.enhanceable}
                            placeholder={placeholder}
                            rows={f.rows || 4}
                            className={`${inputCls} resize-y`}
                          />
                        ) : (
                          <textarea
                            id={id}
                            value={entry[f.key] || ''}
                            onChange={(e) => set({ [f.key]: e.target.value })}
                            placeholder={placeholder}
                            rows={f.rows || 4}
                            className={`${inputCls} resize-y`}
                          />
                        )}
                        {f.hint && <p className="text-xs text-surface-400 mt-1">{f.hint}</p>}
                        {section === 'projects' && f.key === 'description' && (
                          <ProjectAssist entry={entry} onChange={(patch) => set(patch)} />
                        )}
                      </>
                    ) : (
                      <input
                        id={id}
                        type={f.type === 'month' ? 'month' : 'text'}
                        inputMode={f.inputMode}
                        value={entry[f.key] || ''}
                        disabled={disabled}
                        onChange={(e) => set({ [f.key]: e.target.value })}
                        placeholder={disabled ? 'Present' : placeholder}
                        className={inputCls}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

const BULLET_HINT = 'Write one point per line. Each line becomes a bullet on your resume.';

const sectionConfigs = {
  education: {
    title: 'Education',
    addLabel: 'Add Education',
    emptyEntry: { institution: '', degree: '', branch: '', score: '', scoreType: 'CGPA', backlogs: '', startDate: '', endDate: '', current: false, description: '' },
    fields: [
      { key: 'institution', label: (e) => (isSchool(e.degree) ? 'School / Junior College' : 'College / University'), placeholder: (e) => (isSchool(e.degree) ? 'Delhi Public School' : 'JNTU Hyderabad') },
      { key: 'degree', label: 'Degree / Level', type: 'degree' },
      {
        key: 'branch',
        label: (e) => (isSchool(e.degree) ? 'Board / Stream' : e.degree === 'Diploma' ? 'Branch' : 'Branch / Specialization'),
        placeholder: (e) => (e.degree === '10th Standard' ? 'CBSE / ICSE / State Board' : e.degree === '12th Standard' ? 'MPC, State Board' : 'Computer Science and Engineering'),
      },
      { key: 'scoreType', label: 'Score Type', type: 'select', options: ['CGPA', 'Percentage', 'GPA'] },
      { key: 'score', label: (e) => (e.scoreType === 'Percentage' ? 'Percentage' : e.scoreType || 'CGPA'), placeholder: (e) => (e.scoreType === 'Percentage' ? '92.4' : '8.5') },
      { key: 'backlogs', label: 'Active backlogs (optional)', placeholder: '0', showIf: (e) => !isSchool(e.degree), inputMode: 'numeric' },
      { key: 'current', label: 'I am currently studying here', type: 'checkbox' },
      { key: 'startDate', label: 'Start Date', type: 'month' },
      { key: 'endDate', label: (e) => (e.current ? 'End Date' : 'End Date (or expected)'), type: 'month', disabledIf: (e) => e.current },
      {
        key: 'description',
        label: 'Highlights (optional)',
        type: 'textarea',
        rows: 2,
        fullWidth: true,
        placeholder: (e) => (isSchool(e.degree)
          ? 'School topper in Mathematics\nHead of the science club'
          : 'Relevant coursework: Data Structures, DBMS, Operating Systems\nClass representative for 2 years'),
        enhanceable: true,
        hint: 'Coursework, honours, rank or positions held, one per line. Leave empty if none.',
      },
    ],
  },
  experience: {
    title: 'Experience',
    addLabel: 'Add Experience / Internship',
    emptyEntry: { company: '', role: '', location: '', startDate: '', endDate: '', current: false, description: '' },
    fields: [
      { key: 'company', label: 'Company / Organization', placeholder: 'Infosys' },
      { key: 'role', label: 'Role', placeholder: 'Software Engineering Intern' },
      { key: 'location', label: 'Location', placeholder: 'Bengaluru (Remote)' },
      { key: 'current', label: 'I currently work here', type: 'checkbox' },
      { key: 'startDate', label: 'Start Date', type: 'month' },
      { key: 'endDate', label: 'End Date', type: 'month', disabledIf: (e) => e.current },
      { key: 'description', label: 'What did you do?', type: 'textarea', fullWidth: true, placeholder: 'Built REST APIs for the internal dashboard\nWrote unit tests that caught 12 bugs before release', enhanceable: true, hint: BULLET_HINT },
    ],
  },
  projects: {
    title: 'Projects',
    addLabel: 'Add Project',
    emptyEntry: { title: '', techStack: '', link: '', description: '' },
    fields: [
      { key: 'title', label: 'Project Name', placeholder: 'Campus Book Exchange' },
      { key: 'techStack', label: 'Technologies Used', placeholder: 'React, Node.js, MongoDB' },
      { key: 'link', label: 'Link (GitHub / live demo)', placeholder: 'github.com/you/project', fullWidth: true },
      { key: 'description', label: 'Description', type: 'textarea', fullWidth: true, placeholder: 'Not sure what to write? Use “Help me write this” below.', enhanceable: true, hint: BULLET_HINT },
    ],
  },
  certifications: {
    title: 'Certifications',
    addLabel: 'Add Certification',
    emptyEntry: { name: '', issuer: '', date: '', link: '' },
    fields: [
      { key: 'name', label: 'Certification', placeholder: 'AWS Cloud Practitioner' },
      { key: 'issuer', label: 'Issuer', placeholder: 'Amazon Web Services / NPTEL / Coursera' },
      { key: 'date', label: 'Date', type: 'month' },
      { key: 'link', label: 'Credential Link', placeholder: 'https://...' },
    ],
  },
  achievements: {
    title: 'Achievements',
    addLabel: 'Add Achievement',
    emptyEntry: { title: '', description: '', date: '' },
    fields: [
      { key: 'title', label: 'Achievement', placeholder: 'Winner, Smart India Hackathon 2025' },
      { key: 'date', label: 'Date', type: 'month' },
      { key: 'description', label: 'Details (optional)', type: 'textarea', rows: 2, fullWidth: true, placeholder: 'Led a team of 5 to build…', enhanceable: 'short' },
    ],
  },
};

export default function SectionEditor({ section, data = [], onChange }) {
  const config = sectionConfigs[section];
  if (!config) return null;
  const list = Array.isArray(data) ? data : [];

  const addEntry = () => onChange([...list, { ...config.emptyEntry }]);
  const updateEntry = (index, updated) => onChange(list.map((e, i) => (i === index ? updated : e)));
  const removeEntry = (index) => onChange(list.filter((_, i) => i !== index));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-surface-700">{config.title}</h3>
        <span className="text-xs text-surface-400">{list.length} entr{list.length === 1 ? 'y' : 'ies'}</span>
      </div>

      <AnimatePresence>
        {list.map((entry, i) => (
          <EntryCard key={i} section={section} entry={entry} index={i} fields={config.fields} onChange={updateEntry} onRemove={removeEntry} />
        ))}
      </AnimatePresence>

      <button
        type="button"
        onClick={addEntry}
        className="w-full py-2.5 rounded-xl border-2 border-dashed border-surface-300 hover:border-primary-400 text-surface-400 hover:text-primary-500 flex items-center justify-center gap-2 text-sm font-medium transition-all hover:bg-primary-50/50"
      >
        <HiOutlinePlus /> {config.addLabel}
      </button>
    </div>
  );
}
