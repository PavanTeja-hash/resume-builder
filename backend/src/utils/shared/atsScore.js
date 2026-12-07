// COPY of frontend/src/utils/atsScore.js — keep the two in sync. The server recomputes
// the ATS score with it so the stored score can't be forged by the client.

// ATS score + job-description match engine.
// Pure functions, runs in the browser: instant, free, no API calls.
// Input: a resume in the normalized editor shape (see utils/resumeData.js).

const lc = (s) => String(s || '').toLowerCase();
const lines = (t) => String(t || '').split(/\r?\n/).map((l) => l.replace(/^\s*[-•*–·]\s*/, '').trim()).filter(Boolean);

const ACTION_VERBS = [
  'built', 'developed', 'designed', 'implemented', 'created', 'led', 'managed', 'improved', 'reduced',
  'increased', 'optimized', 'automated', 'launched', 'deployed', 'integrated', 'engineered', 'analyzed',
  'architected', 'collaborated', 'coordinated', 'delivered', 'established', 'organized', 'researched',
  'streamlined', 'trained', 'won', 'achieved', 'migrated', 'refactored', 'tested', 'debugged', 'wrote',
  'published', 'presented', 'mentored', 'spearheaded', 'initiated', 'scaled', 'secured', 'resolved',
];
const WEAK_STARTS = ['i ', 'i made', 'made ', 'did ', 'worked on', 'helped', 'responsible for', 'was ', 'we '];

// Common tech / professional keywords used to read job descriptions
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
const hasWord = (text, kw) => {
  // word-ish boundaries that still work for c++, .net, node.js, ci/cd
  const re = new RegExp(`(^|[^a-z0-9+#.])${escapeRe(kw)}($|[^a-z0-9+#])`, 'i');
  return re.test(text);
};

function resumeText(r) {
  const p = r.personalInfo || {};
  return lc([
    p.fullName, r.summary, r.selectedRole,
    ...(r.skills || []),
    ...(r.education || []).flatMap((e) => [e.degree, e.branch, e.institution, e.description]),
    ...(r.experience || []).flatMap((e) => [e.role, e.company, e.description]),
    ...(r.projects || []).flatMap((x) => [x.title, x.techStack, x.description]),
    ...(r.certifications || []).flatMap((c) => (typeof c === 'string' ? [c] : [c.name, c.title, c.issuer])),
    ...(r.achievements || []).flatMap((a) => (typeof a === 'string' ? [a] : [a.title, a.description])),
  ].filter(Boolean).join('\n'));
}

function allBullets(r) {
  return [
    ...(r.experience || []).flatMap((e) => lines(e.description)),
    ...(r.projects || []).flatMap((x) => lines(x.description)),
  ];
}

// ---------- ATS score ----------
// Returns { score 0-100, grade, checks: [{id,label,points,max,ok,tip}], tips: [string] }
export function computeATSScore(r, roleSkills = []) {
  if (!r) return { score: 0, grade: 'Start', checks: [], tips: [] };
  const p = r.personalInfo || {};
  const checks = [];
  const add = (id, label, points, max, tip) => checks.push({ id, label, points: Math.round(points), max, ok: points >= max * 0.8, tip });

  // 1. Contact info (10)
  const contact = [p.fullName, p.email, p.phone].filter((x) => String(x || '').trim()).length;
  const emailOk = /\S+@\S+\.\S+/.test(p.email || '');
  const links = [p.linkedin, p.github, p.portfolio].filter(Boolean).length;
  add('contact', 'Contact details', (contact / 3) * 7 + (links ? 3 : 0) - (p.email && !emailOk ? 3 : 0), 10,
    contact < 3 ? 'Add your full name, email and phone number.'
      : !links ? 'Add a LinkedIn or GitHub link — recruiters check them.'
        : p.email && !emailOk ? 'Your email looks invalid.' : '');

  // 2. Summary (10)
  const sumWords = String(r.summary || '').trim().split(/\s+/).filter(Boolean).length;
  add('summary', 'Profile summary', sumWords === 0 ? 0 : sumWords < 20 ? 5 : sumWords <= 80 ? 10 : 6, 10,
    sumWords === 0 ? 'Add a 2–3 line summary saying who you are and the role you want.'
      : sumWords < 20 ? 'Your summary is very short — aim for 2–3 lines (25–60 words).'
        : sumWords > 80 ? 'Your summary is long — keep it under 60 words.' : '');

  // 3. Education (10)
  const edu = (r.education || []).filter((e) => e.institution || e.degree);
  const eduWithScore = edu.filter((e) => String(e.score || '').trim());
  add('education', 'Education', edu.length ? 6 + (eduWithScore.length ? 4 : 0) : 0, 10,
    !edu.length ? 'Add your college (and 12th/10th if your placement cell asks for it).'
      : !eduWithScore.length ? 'Add your CGPA or percentage — campus recruiters filter on it.' : '');

  // 4. Projects / experience depth (15)
  const exp = (r.experience || []).filter((e) => e.company || e.role);
  const proj = (r.projects || []).filter((x) => x.title);
  const depth = Math.min(exp.length * 6 + proj.length * 5, 15);
  add('depth', 'Projects & experience', depth, 15,
    !exp.length && !proj.length ? 'Add at least 2 projects — for students they matter as much as experience.'
      : depth < 15 ? (proj.length < 2 ? 'Add one more project to show range.' : 'Add an internship, hackathon or freelance work if you have one.') : '');

  // 5. Bullet quality: action verbs (15)
  const bullets = allBullets(r);
  const strong = bullets.filter((b) => ACTION_VERBS.some((v) => lc(b).startsWith(v)));
  const weak = bullets.filter((b) => WEAK_STARTS.some((w) => lc(b).startsWith(w)));
  const verbRatio = bullets.length ? strong.length / bullets.length : 0;
  add('verbs', 'Strong action verbs', bullets.length ? verbRatio * 15 : 0, 15,
    !bullets.length ? 'Describe your projects in bullet points (one line each).'
      : weak.length ? `Start bullets with action verbs like "Built", "Developed", "Improved" — e.g. rewrite "${weak[0].slice(0, 40)}…".`
        : verbRatio < 0.8 ? 'Start every bullet with an action verb (Built, Designed, Led…).' : '');

  // 6. Quantified impact (15)
  const quantified = bullets.filter((b) => /\d|%|₹|\$/.test(b));
  const qRatio = bullets.length ? quantified.length / bullets.length : 0;
  add('numbers', 'Measurable results', bullets.length ? Math.min(qRatio / 0.5, 1) * 15 : 0, 15,
    qRatio < 0.5 ? 'Add numbers to at least half your bullets — users, %, time saved, team size, marks.' : '');

  // 7. Skills + role keywords (15)
  const skills = (r.skills || []).filter(Boolean);
  const text = resumeText(r);
  const roleHits = roleSkills.filter((s) => hasWord(text, lc(s)));
  const skillPts = Math.min(skills.length / 8, 1) * 7
    + (roleSkills.length ? Math.min(roleHits.length / Math.min(roleSkills.length, 8), 1) * 8 : (skills.length >= 6 ? 8 : 4));
  const missingRole = roleSkills.filter((s) => !hasWord(text, lc(s))).slice(0, 4);
  add('skills', 'Skills & keywords', skillPts, 15,
    skills.length < 6 ? 'List at least 6–10 relevant skills.'
      : missingRole.length && roleHits.length < 6 ? `For ${r.selectedRole || 'your role'}, consider adding (only if you know them): ${missingRole.join(', ')}.` : '');

  // 8. Length & bullet length (10)
  const words = text.split(/\s+/).filter(Boolean).length;
  const longBullets = bullets.filter((b) => b.split(/\s+/).length > 30);
  const lenPts = (words < 150 ? 4 : words > 700 ? 6 : 10) - (longBullets.length ? 3 : 0);
  add('length', 'Length & readability', Math.max(lenPts, 0), 10,
    words < 150 ? 'Your resume is thin — add more detail to projects and skills.'
      : words > 700 ? 'Too long for one page — cut weaker points.'
        : longBullets.length ? 'Some bullets are too long — keep each under 2 lines.' : '');

  const score = Math.max(0, Math.min(100, checks.reduce((s, c) => s + c.points, 0)));
  const grade = score >= 85 ? 'Excellent' : score >= 70 ? 'Good' : score >= 50 ? 'Fair' : 'Needs work';
  const tips = checks.filter((c) => c.tip).sort((a, b) => (b.max - b.points) - (a.max - a.points)).map((c) => c.tip);
  return { score, grade, checks, tips };
}

// ---------- Job description match ----------
// Returns { score 0-100, matched: [kw], missing: [kw], extraTerms: [kw] }
export function matchJobDescription(r, jdText) {
  const jd = lc(jdText);
  if (!r || jd.trim().length < 30) return { score: 0, matched: [], missing: [], extraTerms: [] };
  const text = resumeText(r);

  const jdKeywords = KEYWORDS.filter((k) => hasWord(jd, k));
  // Also pick up capitalized / tech-looking tokens repeated in the JD (e.g. "Salesforce", "SAP")
  const counts = {};
  for (const m of String(jdText).matchAll(/\b([A-Z][A-Za-z0-9+#.]{2,})\b/g)) {
    const w = m[1].replace(/\.$/, '');
    counts[w] = (counts[w] || 0) + 1;
  }
  const STOP = new Set(['The', 'And', 'You', 'Our', 'We', 'This', 'With', 'For', 'Your', 'Will', 'Are', 'Job', 'Role',
    'Team', 'Company', 'Experience', 'Skills', 'Requirements', 'Responsibilities', 'Qualifications', 'Must', 'Should',
    'Good', 'Strong', 'Ability', 'Knowledge', 'About', 'Who', 'What', 'Work', 'Location', 'Salary', 'India', 'Apply']);
  const extraTerms = Object.entries(counts)
    .filter(([w, c]) => c >= 2 && !STOP.has(w) && !jdKeywords.includes(lc(w)))
    .map(([w]) => lc(w))
    .slice(0, 8);

  const all = [...new Set([...jdKeywords, ...extraTerms])];
  if (!all.length) return { score: 0, matched: [], missing: [], extraTerms: [] };
  const matched = all.filter((k) => hasWord(text, k));
  const missing = all.filter((k) => !hasWord(text, k));
  return { score: Math.round((matched.length / all.length) * 100), matched, missing, extraTerms };
}
