import { Link } from 'react-router-dom';

// App logo
export function BrandMark({ to = '/dashboard', compact = false }) {
  return (
    <Link to={to} className="flex items-center gap-2 min-w-0" aria-label="Resume Builder home">
      <div className="w-8 h-8 rounded-lg bg-surface-900 flex items-center justify-center shrink-0">
        <span className="text-white font-bold text-sm">R</span>
      </div>
      {!compact && <span className="font-bold text-lg tracking-tight text-surface-900 hidden sm:inline">Resume Builder</span>}
    </Link>
  );
}
