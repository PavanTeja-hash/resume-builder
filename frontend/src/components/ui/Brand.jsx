import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import useAuthStore from '../../store/authStore';

// ---------------------------------------------------------------------------
// College branding: the TPO's accent colour replaces the primary palette app-wide.
// Shades are mixed from the accent; the 500/600 shades are darkened until white
// text on them stays readable (WCAG contrast ≥ 4.5).
// ---------------------------------------------------------------------------
const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbToHex = (c) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lum = (c) => {
  const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrastWithWhite = (c) => 1.05 / (lum(c) + 0.05);

export function paletteFrom(accent) {
  if (!/^#[0-9a-fA-F]{6}$/.test(accent || '')) return null;
  let base = hexToRgb(accent);
  for (let i = 0; i < 12 && contrastWithWhite(base) < 4.5; i++) base = mix(base, [0, 0, 0], 0.12);
  const W = [255, 255, 255];
  const K = [0, 0, 0];
  return {
    50: mix(base, W, 0.93), 100: mix(base, W, 0.86), 200: mix(base, W, 0.72), 300: mix(base, W, 0.55),
    400: mix(base, W, 0.3), 500: base, 600: mix(base, K, 0.12), 700: mix(base, K, 0.25), 800: mix(base, K, 0.38), 900: mix(base, K, 0.5),
  };
}

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

export function applyAccent(accent) {
  const root = document.documentElement;
  const p = paletteFrom(accent);
  for (const s of SHADES) {
    if (p) root.style.setProperty(`--color-primary-${s}`, rgbToHex(p[s]));
    else root.style.removeProperty(`--color-primary-${s}`);
  }
  if (p) {
    root.style.setProperty('--color-accent-400', rgbToHex(p[400]));
    root.style.setProperty('--color-accent-500', rgbToHex(p[600]));
  } else {
    root.style.removeProperty('--color-accent-400');
    root.style.removeProperty('--color-accent-500');
  }
}

// Mount once (in App): keeps the palette in sync with the signed-in user's college
export function BrandingStyle() {
  const accent = useAuthStore((s) => (s.token ? s.user?.branding?.accentColor : null));
  const token = useAuthStore((s) => s.token);
  const refreshMe = useAuthStore((s) => s.refreshMe);
  useEffect(() => { applyAccent(accent); }, [accent]);
  // Pick up branding/role changes made elsewhere (e.g. by the TPO) once per session
  useEffect(() => { if (token) refreshMe(); }, [token, refreshMe]);
  return null;
}

// App logo + (when set) the college logo
export function BrandMark({ to = '/dashboard', compact = false }) {
  const branding = useAuthStore((s) => (s.token ? s.user?.branding : null));
  return (
    <Link to={to} className="flex items-center gap-2 min-w-0" aria-label="ResumeAI home">
      <div className="w-8 h-8 rounded-lg bg-primary-500 flex items-center justify-center shrink-0">
        <span className="text-white font-bold text-sm">R</span>
      </div>
      {!compact && <span className="font-bold text-lg text-surface-900 hidden sm:inline">ResumeAI</span>}
      {branding?.logo && (
        <>
          <span className="w-px h-6 bg-surface-200 mx-1 shrink-0" aria-hidden="true" />
          <img src={branding.logo} alt={branding.name || 'College logo'} className="h-8 max-w-[110px] object-contain shrink-0" />
        </>
      )}
    </Link>
  );
}
