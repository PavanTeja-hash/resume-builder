// Keyword helpers for job descriptions (server side).
// KEYWORDS mirrors frontend/src/utils/atsScore.js — the two apps deploy separately.

const lc = (s) => String(s || '').toLowerCase();

const KEYWORDS = [
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'c', 'go', 'golang', 'rust', 'kotlin', 'swift', 'php', 'ruby', 'r',
  'html', 'css', 'react', 'react native', 'next.js', 'angular', 'vue', 'vue.js', 'svelte', 'redux', 'tailwind', 'bootstrap',
  'node.js', 'express', 'express.js', 'django', 'flask', 'fastapi', 'spring', 'spring boot', '.net', 'laravel',
  'sql', 'mysql', 'postgresql', 'mongodb', 'redis', 'firebase', 'oracle', 'nosql', 'dbms',
  'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'ci/cd', 'jenkins', 'linux', 'git', 'github', 'terraform',
  'rest api', 'rest apis', 'graphql', 'microservices', 'system design', 'oop', 'data structures', 'algorithms', 'dsa',
  'machine learning', 'deep learning', 'nlp', 'computer vision', 'tensorflow', 'pytorch', 'scikit-learn', 'pandas',
  'numpy', 'statistics', 'data analysis', 'data visualization', 'excel', 'power bi', 'tableau', 'etl', 'spark', 'hadoop',
  'figma', 'ui/ux', 'responsive design', 'testing', 'unit testing', 'jest', 'selenium', 'agile', 'scrum', 'jira',
  'android', 'ios', 'flutter', 'cybersecurity', 'networking', 'cloud', 'devops', 'blockchain', 'generative ai', 'llm',
  'communication', 'teamwork', 'leadership', 'problem solving', 'analytical', 'sales', 'marketing', 'seo', 'content writing',
  'accounting', 'finance', 'tally', 'gst', 'autocad', 'solidworks', 'matlab', 'embedded', 'iot', 'arduino', 'vlsi', 'plc',
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const hasWord = (text, kw) => new RegExp(`(^|[^a-z0-9+#.])${escapeRe(kw)}($|[^a-z0-9+#])`, 'i').test(text);

// Known keywords that appear in a text
export const keywordsIn = (text) => KEYWORDS.filter((k) => hasWord(lc(text), k));

// Plain text of a resume (DB row or editor shape)
export function resumePlainText(r) {
  const p = r.personalInfo || r.personal_info || {};
  const lines = (v) => (Array.isArray(v) ? v.join('\n') : v || '');
  return lc([
    p.fullName, r.summary, r.selectedRole || r.selected_role,
    ...(Array.isArray(r.skills) ? r.skills.flatMap((s) => (typeof s === 'string' ? [s] : [s?.category, ...(s?.items || [])])) : []),
    ...(r.education || []).flatMap((e) => [e.degree, e.branch, e.institution, e.description]),
    ...(r.experience || []).flatMap((e) => [e.role, e.position, e.company, e.description, lines(e.bullets)]),
    ...(r.projects || []).flatMap((x) => [x.title, x.name, x.techStack, x.technologies, x.description, lines(x.bullets)]),
    ...(r.certifications || []).flatMap((c) => [c?.name, c?.issuer]),
    ...(r.achievements || []).flatMap((a) => [a?.title, a?.description]),
  ].filter(Boolean).join('\n'));
}

// JD match score 0-100: share of the JD's known keywords found on the resume
export function jdMatchScore(resume, jd) {
  const wanted = keywordsIn(jd);
  if (!wanted.length) return null;
  const text = resumePlainText(resume);
  return Math.round((wanted.filter((k) => hasWord(text, k)).length / wanted.length) * 100);
}
