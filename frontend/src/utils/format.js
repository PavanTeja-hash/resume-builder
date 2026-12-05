// Small display helpers shared by the dashboard and placement-cell pages
export function getTimeAgo(date) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const diff = Math.floor((Date.now() - d) / 1000);
  if (diff < 60) return 'Edited just now';
  if (diff < 3600) return `Edited ${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `Edited ${Math.floor(diff / 3600)} h ago`;
  if (diff < 604800) return `Edited ${Math.floor(diff / 86400)} d ago`;
  return `Edited ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
}

export function scoreTone(score) {
  if (score == null) return 'bg-surface-100 text-surface-500 ring-surface-200';
  if (score >= 85) return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
  if (score >= 70) return 'bg-primary-50 text-primary-700 ring-primary-200';
  if (score >= 50) return 'bg-amber-50 text-amber-700 ring-amber-200';
  return 'bg-red-50 text-red-700 ring-red-200';
}
