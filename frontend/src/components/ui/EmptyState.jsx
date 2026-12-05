// Friendly empty states with small inline illustrations (no image downloads).
const ART = {
  resume: (
    <svg viewBox="0 0 120 100" className="w-full h-full" aria-hidden="true">
      <ellipse cx="60" cy="92" rx="42" ry="5" fill="var(--color-primary-100)" />
      <rect x="30" y="10" width="52" height="70" rx="6" fill="#fff" stroke="var(--color-primary-300)" strokeWidth="2" />
      <rect x="38" y="20" width="24" height="5" rx="2.5" fill="var(--color-primary-500)" />
      <rect x="38" y="31" width="36" height="3" rx="1.5" fill="var(--color-primary-200)" />
      <rect x="38" y="38" width="30" height="3" rx="1.5" fill="var(--color-primary-200)" />
      <rect x="38" y="49" width="36" height="3" rx="1.5" fill="#e2e8f0" />
      <rect x="38" y="56" width="26" height="3" rx="1.5" fill="#e2e8f0" />
      <circle cx="84" cy="66" r="14" fill="var(--color-primary-500)" />
      <path d="M84 59v14M77 66h14" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  ),
  drives: (
    <svg viewBox="0 0 120 100" className="w-full h-full" aria-hidden="true">
      <ellipse cx="60" cy="92" rx="42" ry="5" fill="var(--color-primary-100)" />
      <rect x="22" y="30" width="76" height="52" rx="8" fill="#fff" stroke="var(--color-primary-300)" strokeWidth="2" />
      <path d="M46 30v-8a6 6 0 016-6h16a6 6 0 016 6v8" fill="none" stroke="var(--color-primary-400)" strokeWidth="2.5" />
      <rect x="22" y="46" width="76" height="6" fill="var(--color-primary-100)" />
      <rect x="54" y="43" width="12" height="12" rx="3" fill="var(--color-primary-500)" />
    </svg>
  ),
  students: (
    <svg viewBox="0 0 120 100" className="w-full h-full" aria-hidden="true">
      <ellipse cx="60" cy="92" rx="42" ry="5" fill="var(--color-primary-100)" />
      <circle cx="42" cy="40" r="12" fill="var(--color-primary-200)" />
      <circle cx="78" cy="40" r="12" fill="var(--color-primary-300)" />
      <path d="M22 82c2-14 10-22 20-22s18 8 20 22" fill="var(--color-primary-200)" />
      <path d="M58 82c2-14 10-22 20-22s18 8 20 22" fill="var(--color-primary-300)" />
      <path d="M48 18l12-6 12 6-12 6z" fill="var(--color-primary-500)" />
    </svg>
  ),
  questions: (
    <svg viewBox="0 0 120 100" className="w-full h-full" aria-hidden="true">
      <ellipse cx="60" cy="92" rx="42" ry="5" fill="var(--color-primary-100)" />
      <rect x="18" y="16" width="56" height="40" rx="10" fill="var(--color-primary-500)" />
      <path d="M30 56l-6 12 16-12" fill="var(--color-primary-500)" />
      <text x="46" y="44" textAnchor="middle" fontSize="26" fontWeight="700" fill="#fff">?</text>
      <rect x="54" y="40" width="48" height="34" rx="10" fill="#fff" stroke="var(--color-primary-300)" strokeWidth="2" />
      <rect x="62" y="50" width="30" height="3" rx="1.5" fill="var(--color-primary-200)" />
      <rect x="62" y="58" width="22" height="3" rx="1.5" fill="var(--color-primary-200)" />
    </svg>
  ),
};

export default function EmptyState({ art = 'resume', title, children, action }) {
  return (
    <div className="text-center py-14 px-6">
      <div className="w-36 h-28 mx-auto mb-4">{ART[art] || ART.resume}</div>
      <h3 className="text-lg font-semibold text-surface-900 mb-1">{title}</h3>
      {children && <p className="text-sm text-surface-500 max-w-sm mx-auto mb-6">{children}</p>}
      {action}
    </div>
  );
}
