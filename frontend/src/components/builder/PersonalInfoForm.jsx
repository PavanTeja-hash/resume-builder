import AIPolishTextarea from '../ui/AIPolishTextarea';
import { HiOutlineUser, HiOutlineMail, HiOutlinePhone, HiOutlineLocationMarker, HiOutlineGlobeAlt, HiOutlineLink, HiOutlineBriefcase } from 'react-icons/hi';

const fields = [
  { key: 'fullName', label: 'Full Name', icon: HiOutlineUser, placeholder: 'Aarav Sharma', required: true, autoComplete: 'name' },
  { key: 'email', label: 'Email', icon: HiOutlineMail, placeholder: 'aarav@example.com', type: 'email', required: true, autoComplete: 'email' },
  { key: 'phone', label: 'Phone', icon: HiOutlinePhone, placeholder: '+91 98765 43210', type: 'tel', autoComplete: 'tel' },
  { key: 'location', label: 'Location', icon: HiOutlineLocationMarker, placeholder: 'Hyderabad, India' },
  { key: 'linkedin', label: 'LinkedIn', icon: HiOutlineGlobeAlt, placeholder: 'linkedin.com/in/aarav' },
  { key: 'github', label: 'GitHub', icon: HiOutlineLink, placeholder: 'github.com/aarav' },
  { key: 'portfolio', label: 'Portfolio', icon: HiOutlineBriefcase, placeholder: 'aarav.dev or behance.net/aarav', fullWidth: true },
];

export default function PersonalInfoForm({ data = {}, summary = '', onChange, onSummaryChange }) {
  const handleChange = (key, value) => onChange({ ...data, [key]: value });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {fields.map(({ key, label, icon: Icon, placeholder, type, required, autoComplete, fullWidth }) => (
          <div key={key} className={key === 'fullName' || fullWidth ? 'md:col-span-2' : ''}>
            <label htmlFor={`pi-${key}`} className="block text-sm font-medium text-surface-600 mb-1.5">
              {label} {required && <span className="text-red-400">*</span>}
            </label>
            <div className="relative">
              <Icon className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" aria-hidden="true" />
              <input
                id={`pi-${key}`}
                type={type || 'text'}
                value={data[key] || ''}
                onChange={(e) => handleChange(key, e.target.value)}
                placeholder={placeholder}
                autoComplete={autoComplete}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-surface-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none text-base sm:text-sm transition-colors"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Summary / Objective (stored at the top level of the resume, where templates and the writer read it) */}
      <div>
        <label htmlFor="pi-summary" className="block text-sm font-medium text-surface-600 mb-1.5">Professional Summary</label>
        <AIPolishTextarea
          id="pi-summary"
          value={summary}
          onChange={onSummaryChange}
          kind="summary"
          placeholder="Who you are + what you're good at + the role you want. e.g. Final-year CSE student who has built 3 full-stack web apps in React and Node, looking for a software developer role."
          rows={3}
          className="w-full px-4 py-2.5 rounded-lg border border-surface-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none text-base sm:text-sm resize-y transition-colors"
        />
        <p className="text-xs text-surface-400 mt-1">Rough notes are fine. Tap Enhance to turn them into two or three clear sentences, or leave this empty and the Quick fill step can write one.</p>
      </div>
    </div>
  );
}
