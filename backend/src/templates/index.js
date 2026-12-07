import { classicLatexTemplate } from './classic-latex.js';
import { modernCleanTemplate } from './modern-clean.js';
import { minimalTemplate } from './minimal.js';
import { twoColumnTemplate } from './two-column.js';
import { boldTemplate } from './bold.js';
import { atsOptimizedTemplate } from './ats-optimized.js';
import { sampleResume } from './sample.js';

const templates = {
  'classic-latex': classicLatexTemplate,
  'modern-clean': modernCleanTemplate,
  'minimal': minimalTemplate,
  'two-column': twoColumnTemplate,
  'bold': boldTemplate,
  'ats-optimized': atsOptimizedTemplate,
};

export const templateMeta = [
  {
    id: 'classic-latex',
    name: 'Classic LaTeX',
    description: 'The timeless academic look — clean, structured, and universally respected',
    tags: ['Professional', 'Academic', 'ATS-Friendly'],
  },
  {
    id: 'modern-clean',
    name: 'Modern Clean',
    description: 'Subtle color accents with a contemporary feel',
    tags: ['Modern', 'Colorful', 'Professional'],
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Elegant simplicity with generous whitespace',
    tags: ['Clean', 'Simple', 'Elegant'],
  },
  {
    id: 'two-column',
    name: 'Two Column',
    description: 'Sidebar layout for skills and contact — great for tech roles',
    tags: ['Tech', 'Creative', 'Compact'],
  },
  {
    id: 'bold',
    name: 'Bold',
    description: 'Strong headings and confident typography',
    tags: ['Bold', 'Impactful', 'Stand Out'],
  },
  {
    id: 'ats-optimized',
    name: 'ATS Optimized',
    description: 'Maximum machine readability — built to pass any ATS',
    tags: ['ATS', 'Safe', 'Corporate'],
  },
];

export function generateResumeHTML(resumeData) {
  const templateId = resumeData.templateId || resumeData.template_id || 'classic-latex';
  // hasOwn: ids like "constructor" or "toString" must not resolve to Object.prototype
  const templateFn = Object.hasOwn(templates, templateId) ? templates[templateId] : classicLatexTemplate;
  return withOnePageFit(templateFn(normalizeData(resumeData)));
}

export function generateSampleHTML(templateId) {
  return generateResumeHTML({ ...sampleResume, templateId });
}

// ---------------------------------------------------------------------------
// One-page A4 fitting.
// Every template is rendered at A4 width. If the content is taller than one
// A4 page, the script below finds the largest zoom factor (down to MIN_SCALE)
// at which the content fits, widening the layout by 1/zoom so the page still
// spans the full 210mm. The same script runs in the live preview iframe and in
// the headless browser that prints the PDF, so both always match.
// ---------------------------------------------------------------------------
const MIN_SCALE = 0.7;

const FIT_STYLE = `<style id="a4-fit">
  @page { size: A4; margin: 0; }
  html { background: #fff; }
  html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { width: 210mm !important; max-width: none !important; margin: 0 !important; }
  html.fit-measuring * { min-height: 0 !important; }
</style>`;

const FIT_SCRIPT = `<script>
(function () {
  var PAGE_H = 297 * 96 / 25.4;
  var MIN = ${MIN_SCALE};
  var root = document.documentElement;
  function heightAt(z) {
    document.body.style.width = (210 / z) + 'mm';
    root.style.setProperty('--fit', z);
    return document.body.scrollHeight;
  }
  function fit() {
    var body = document.body;
    body.style.zoom = '';
    root.classList.add('fit-measuring');
    var z = 1;
    if (heightAt(1) > PAGE_H + 1) {
      if (heightAt(MIN) * MIN > PAGE_H + 1) {
        z = MIN;
      } else {
        var lo = MIN, hi = 1;
        for (var i = 0; i < 12; i++) {
          var mid = (lo + hi) / 2;
          if (heightAt(mid) * mid <= PAGE_H) lo = mid; else hi = mid;
        }
        z = Math.floor(lo * 1000) / 1000;
      }
    }
    var h = heightAt(z);
    root.classList.remove('fit-measuring');
    body.style.zoom = z;
    var result = { scale: z, overflow: h * z > PAGE_H + 1 };
    window.__resumeFit = result;
    root.setAttribute('data-fit-done', '1');
    try { parent.postMessage({ type: 'resume-fit', scale: result.scale, overflow: result.overflow }, '*'); } catch (e) {}
  }
  var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  var done = false;
  function run() { if (!done) { done = true; requestAnimationFrame(fit); } }
  ready.then(run);
  setTimeout(run, 2500);
})();
</script>`;

export function withOnePageFit(html) {
  return html
    .replace('</head>', `${FIT_STYLE}</head>`)
    .replace(/<\/body>\s*<\/html>\s*$/, `${FIT_SCRIPT}</body></html>`);
}

// ---------------------------------------------------------------------------
// Normalization: accepts both the current editor field names and older ones
// (e.g. position/role, name/title, field/branch, gpa/score, website/portfolio)
// so every saved resume renders the same way.
// ---------------------------------------------------------------------------
function normalizeData(data) {
  const p = data.personalInfo || data.personal_info || {};
  return {
    personalInfo: {
      ...p,
      portfolio: p.portfolio || p.website || '',
    },
    education: arr(data.education).map((e) => ({
      ...e,
      branch: e.branch || e.field || '',
      score: e.score || e.gpa || '',
      scoreType: e.scoreType || (/%/.test(e.score || e.gpa || '') ? 'Percentage' : 'CGPA'),
      bullets: mergeBullets(e.bullets, e.description),
    })),
    experience: arr(data.experience).map((e) => ({
      ...e,
      role: e.role || e.position || '',
      bullets: mergeBullets(e.bullets, e.description),
    })),
    projects: arr(data.projects).map((p) => ({
      ...p,
      title: p.title || p.name || '',
      techStack: p.techStack || p.technologies || '',
      bullets: mergeBullets(p.bullets, p.description),
    })),
    skills: arr(data.skills)
      .filter((s) => s && (typeof s === 'string' || s.category || s.items))
      .map((s) => (typeof s === 'string' ? s : { ...s, items: arr(s.items) })),
    certifications: arr(data.certifications),
    achievements: arr(data.achievements),
    languages: arr(data.languages)
      .map((l) => (typeof l === 'string' ? { language: l } : l))
      .filter((l) => l && l.language),
    hobbies: toList(data.hobbies).join(', '),
    summary: data.summary || p.summary || '',
    sectionOrder: [data.sectionOrder, data.section_order].find(Array.isArray) || [
      'personalInfo', 'summary', 'education', 'experience',
      'projects', 'skills', 'certifications', 'achievements',
      'languages', 'hobbies',
    ],
  };
}

function arr(v) {
  return Array.isArray(v) ? v.filter(Boolean) : [];
}

// Hobbies arrive as an array, a comma list, or (older rows) a Postgres array literal like {"a","b"}
export function toList(v) {
  if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
  if (!v || typeof v !== 'string') return [];
  let s = v.trim();
  if (s.startsWith('{') && s.endsWith('}')) s = s.slice(1, -1);
  return s.split(',').map((x) => x.trim().replace(/^"|"$/g, '')).filter(Boolean);
}

// Each line of a description becomes one bullet point
function splitLines(text) {
  if (!text || typeof text !== 'string') return [];
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-•*–·]\s*/, '').trim())
    .filter(Boolean);
}

function mergeBullets(bullets, description) {
  const out = [];
  for (const b of [...arr(bullets), ...splitLines(description)]) {
    if (!out.some((x) => x.toLowerCase() === String(b).toLowerCase())) out.push(String(b));
  }
  return out;
}

// Helper: escape HTML
export function esc(str) {
  if (str === null || str === undefined || str === '') return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Helper: safe absolute URL for href attributes ("github.com/x" -> "https://github.com/x")
export function url(u) {
  if (!u) return '';
  const s = String(u).trim();
  if (/^(https?:|mailto:)/i.test(s)) return esc(s);
  return esc(`https://${s.replace(/^[a-z]+:\/*/i, '')}`);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Helper: format date ("2024-06" -> "Jun 2024"); unknown formats are shown as typed
export function fmtDate(dateStr) {
  if (!dateStr) return '';
  const s = String(dateStr).trim();
  if (s.toLowerCase() === 'present') return 'Present';
  const m = s.match(/^(\d{4})-(\d{1,2})(?:-\d{1,2})?$/);
  if (m) {
    const month = MONTHS[Number(m[2]) - 1];
    return month ? `${month} ${m[1]}` : m[1];
  }
  return esc(s);
}

// Helper: "Jun 2023 – Present", "2021", or "" when no dates were entered
export function dateRange(e, sep = '–') {
  const start = fmtDate(e.startDate);
  const end = e.current ? 'Present' : fmtDate(e.endDate);
  if (start && end) return `${start} ${sep} ${end}`;
  return start || end || '';
}

// Helper: links are shown as short clickable labels, never raw URLs
export function projectLink(p) {
  return p.link ? `<a href="${url(p.link)}">View Project</a>` : '';
}

export function credLink(c) {
  return c.link ? `<span style="font-weight:400"> · <a href="${url(c.link)}">View Credential</a></span>` : '';
}

// Helper: " (Mar 2025)" after an achievement title, or ""
export function achDate(a) {
  const d = fmtDate(a.date);
  return d ? ` (${d})` : '';
}

// Helper: "CGPA: 8.5 · Backlogs: 0", "Percentage: 92.4%". Backlogs 0 is shown (it's good news).
export function scoreText(e) {
  const parts = [];
  const score = String(e.score ?? '').trim();
  if (score) {
    const pct = e.scoreType === 'Percentage' && !/%$/.test(score) ? '%' : '';
    parts.push(`${esc(e.scoreType || 'CGPA')}: ${esc(score)}${pct}`);
  }
  const backlogs = String(e.backlogs ?? '').trim();
  if (backlogs !== '') parts.push(`Backlogs: ${esc(backlogs)}`);
  return parts.join(' · ');
}

// Helper: education highlights (coursework, honours) as a bullet list
export function eduBullets(e) {
  return (e.bullets || []).length ? `<ul class="bullets">${e.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : '';
}

// Helper: "B.Tech in Computer Science", but "12th Standard — MPC (State Board)"
export function degreeLine(e) {
  const degree = esc(e.degree);
  const branch = esc(e.branch);
  if (!branch) return degree;
  if (!degree) return branch;
  const school = /(10th|12th|ssc|hsc|intermediate|diploma|standard|class)/i.test(e.degree);
  return school ? `${degree} — ${branch}` : `${degree} in ${branch}`;
}

// ---------------------------------------------------------------------------
// Cover letter: a simple, professional one-page A4 letter. Wrapped in the same
// fit script so the PDF renderer (which waits for it) works unchanged.
// ---------------------------------------------------------------------------
export function generateCoverLetterHTML({ letter = '', personalInfo = {}, company = '', date = new Date() } = {}) {
  const p = personalInfo || {};
  const contact = [p.email, p.phone, p.location].filter(Boolean).map(esc).join(' · ');
  const links = [
    p.linkedin && `<a href="${url(p.linkedin)}">LinkedIn</a>`,
    p.github && `<a href="${url(p.github)}">GitHub</a>`,
    p.portfolio && `<a href="${url(p.portfolio)}">Portfolio</a>`,
  ].filter(Boolean).join(' · ');
  const paras = String(letter).split(/\n{2,}/).map((para) => `<p>${esc(para.trim()).replace(/\n/g, '<br>')}</p>`).join('');
  const when = new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  return withOnePageFit(`<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: Georgia, 'Times New Roman', serif; font-size: 11.5pt; line-height: 1.55; color: #1f2937; padding: 0.9in 0.9in; }
  .head { border-bottom: 1.5px solid #111827; padding-bottom: 10px; margin-bottom: 22px; }
  h1 { font-size: 20pt; letter-spacing: 0.5px; color: #111827; }
  .contact { font-size: 9.5pt; color: #4b5563; margin-top: 3px; }
  a { color: #1d4ed8; text-decoration: none; }
  .meta { font-size: 10pt; color: #4b5563; margin-bottom: 18px; }
  p { margin-bottom: 12px; }
</style>
</head>
<body>
  <div class="head">
    <h1>${esc(p.fullName || 'Your Name')}</h1>
    <div class="contact">${[contact, links].filter(Boolean).join(' · ')}</div>
  </div>
  <div class="meta">${esc(when)}${company ? `<br>${esc(company)}` : ''}</div>
  ${paras}
</body>
</html>`);
}
