// COPY of frontend/src/utils/resumeData.js — keep the two in sync. The server recomputes
// the ATS score with it so the stored score can't be forged by the client.

// Shared helpers for resume data: normalizing saved resumes to the editor's
// field names, and merging AI output into a resume without overwriting it.

export const DEFAULT_SECTION_ORDER = [
  'personalInfo', 'summary', 'education', 'experience', 'projects',
  'skills', 'certifications', 'achievements', 'languages', 'hobbies',
];

const EMPTY_PERSONAL = { fullName: '', email: '', phone: '', location: '', linkedin: '', github: '', portfolio: '' };

const arr = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);
const lc = (s) => String(s || '').trim().toLowerCase();
const key = (s) => lc(s).replace(/[^a-z0-9]+/g, '');

// "a, b" / ["a","b"] / '{"a","b"}' (old rows) -> ["a","b"]
export function toList(v) {
  if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
  if (!v || typeof v !== 'string') return [];
  let s = v.trim();
  if (s.startsWith('{') && s.endsWith('}')) s = s.slice(1, -1);
  return s.split(',').map((x) => x.trim().replace(/^"|"$/g, '')).filter(Boolean);
}

export function splitLines(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-•*–·]\s*/, '').trim())
    .filter(Boolean);
}

// Description lines + any legacy bullets, deduplicated, one per line
function joinLines(description, bullets) {
  const out = [];
  for (const l of [...splitLines(description), ...arr(bullets).map(String)]) {
    if (!out.some((x) => lc(x) === lc(l))) out.push(l);
  }
  return out.join('\n');
}

// Map any saved resume (old or new field names) to the shape the editor uses
export function normalizeResume(r) {
  if (!r) return r;
  const p = { ...EMPTY_PERSONAL, ...(r.personalInfo || r.personal_info || {}) };
  if (!p.portfolio && p.website) p.portfolio = p.website;
  const legacySummary = p.summary;
  delete p.website;
  delete p.summary;

  return {
    ...r,
    title: r.title || 'Untitled Resume',
    templateId: r.templateId || r.template_id || 'classic-latex',
    selectedRole: r.selectedRole || r.selected_role || '',
    personalInfo: p,
    summary: r.summary || legacySummary || '',
    education: arr(r.education).map((e) => ({
      institution: e.institution || '',
      degree: e.degree || '',
      branch: e.branch || e.field || '',
      score: e.score || e.gpa || '',
      scoreType: e.scoreType || (/%/.test(e.score || e.gpa || '') ? 'Percentage' : 'CGPA'),
      startDate: e.startDate || '',
      endDate: e.endDate || '',
      current: !!e.current,
      description: e.description || '',
      backlogs: e.backlogs ?? '',
    })),
    experience: arr(r.experience).map((e) => ({
      company: e.company || '',
      role: e.role || e.position || '',
      location: e.location || '',
      startDate: e.startDate || '',
      endDate: e.endDate || '',
      current: !!e.current,
      description: joinLines(e.description, e.bullets),
    })),
    projects: arr(r.projects).map((p2) => ({
      title: p2.title || p2.name || '',
      techStack: p2.techStack || p2.technologies || '',
      link: p2.link || p2.github || '',
      description: joinLines(p2.description, p2.bullets),
    })),
    skills: arr(r.skills).flatMap((s) => (typeof s === 'string' ? [s] : arr(s.items).map(String))),
    certifications: arr(r.certifications),
    achievements: arr(r.achievements),
    languages: arr(r.languages).map((l) =>
      typeof l === 'string' ? l : `${l.language || ''}${l.proficiency ? ` (${l.proficiency})` : ''}`.trim()
    ).filter(Boolean),
    hobbies: toList(r.hobbies).join(', '),
    freeText: r.freeText || r.free_text || '',
    aiGeneratedContent: r.aiGeneratedContent || r.ai_generated_content || {},
    sectionOrder: r.sectionOrder || r.section_order || DEFAULT_SECTION_ORDER,
  };
}

export function emptyResume() {
  return normalizeResume({ title: 'Untitled Resume' });
}

// ---------------------------------------------------------------------------
// AI merge: adds to what the student already wrote and never replaces it.
// Returns the merged resume, a precise list of what changed, and the AI
// summary when one already existed (so the UI can offer it instead).
// ---------------------------------------------------------------------------
function addLines(existing, newLines) {
  const have = splitLines(existing);
  const added = newLines.filter((l) => l && !have.some((h) => lc(h) === lc(l)));
  return { text: [...have, ...added].join('\n'), added: added.length };
}

function sameName(a, b) {
  const ka = key(a);
  const kb = key(b);
  if (!ka || !kb) return false;
  if (ka === kb || (Math.min(ka.length, kb.length) >= 5 && (ka.includes(kb) || kb.includes(ka)))) return true;
  // "Library App" ~ "Library Management App": every word of the shorter name appears in the longer
  const wa = lc(a).split(/[^a-z0-9]+/).filter(Boolean);
  const wb = lc(b).split(/[^a-z0-9]+/).filter(Boolean);
  const [short, long] = wa.length <= wb.length ? [wa, wb] : [wb, wa];
  return short.length >= 2 && short.every((w) => long.includes(w));
}

function fillEmpty(target, source, fields) {
  let filled = false;
  for (const f of fields) {
    if (!target[f] && source[f]) {
      target[f] = source[f];
      filled = true;
    }
  }
  return filled;
}

// "Projects (1 added, 2 updated)"
function describe(label, added, updated) {
  const parts = [];
  if (added) parts.push(`${added} added`);
  if (updated) parts.push(`${updated} updated`);
  return parts.length ? `${label} (${parts.join(', ')})` : null;
}

// fillOnly (used by PDF import): an entry that already exists only gets its EMPTY
// fields filled — its bullets and tech stack are left exactly as the student wrote them.
export function mergeAIContent(resume, gen, { fillOnly = false } = {}) {
  const next = {
    ...resume,
    experience: [...arr(resume.experience)].map((e) => ({ ...e })),
    projects: [...arr(resume.projects)].map((p) => ({ ...p })),
    skills: [...arr(resume.skills)],
    certifications: [...arr(resume.certifications)],
    achievements: [...arr(resume.achievements)],
  };
  const changes = [];
  let alternativeSummary = null;

  // Summary: fill only if empty; otherwise offer it
  const genSummary = (gen.summary || '').trim();
  if (genSummary) {
    if (!(resume.summary || '').trim()) {
      next.summary = genSummary;
      changes.push('Summary (written)');
    } else if (lc(genSummary) !== lc(resume.summary)) {
      alternativeSummary = genSummary;
    }
  }

  // Skills: union, case-insensitive
  const newSkills = arr(gen.skills).filter((s) => !next.skills.some((h) => lc(h) === lc(s)));
  const uniqueNew = newSkills.filter((s, i) => newSkills.findIndex((x) => lc(x) === lc(s)) === i);
  if (uniqueNew.length) {
    next.skills.push(...uniqueNew);
    changes.push(`Skills (+${uniqueNew.length}: ${uniqueNew.slice(0, 4).join(', ')}${uniqueNew.length > 4 ? '…' : ''})`);
  }

  // Experience: match by company (or role when no company)
  let added = 0;
  let updated = 0;
  for (const g of arr(gen.experience)) {
    const match = next.experience.find((e) => (g.company ? sameName(e.company, g.company) : sameName(e.role, g.role)));
    if (match) {
      const filled = fillEmpty(match, g, ['company', 'role', 'location', 'startDate', 'endDate']);
      if (g.current && !match.current && !match.endDate) match.current = true;
      const res = fillOnly
        ? { text: match.description || arr(g.bullets).join('\n'), added: match.description ? 0 : arr(g.bullets).length }
        : addLines(match.description, arr(g.bullets));
      match.description = res.text;
      if (filled || res.added) updated++;
    } else {
      next.experience.push({
        company: g.company || '', role: g.role || '', location: g.location || '',
        startDate: g.startDate || '', endDate: g.endDate || '', current: !!g.current,
        description: arr(g.bullets).join('\n'),
      });
      added++;
    }
  }
  const expMsg = describe('Experience', added, updated);
  if (expMsg) changes.push(expMsg);

  // Projects: match by title
  added = 0; updated = 0;
  for (const g of arr(gen.projects)) {
    const match = next.projects.find((p) => sameName(p.title, g.title));
    if (match) {
      let filled = fillEmpty(match, g, ['techStack', 'link']);
      if (!fillOnly && match.techStack && g.techStack) {
        const tech = match.techStack.split(',').map((t) => t.trim()).filter(Boolean);
        const extra = g.techStack.split(',').map((t) => t.trim()).filter((t) => t && !tech.some((x) => lc(x) === lc(t)));
        if (extra.length) { match.techStack = [...tech, ...extra].join(', '); filled = true; }
      }
      const res = fillOnly
        ? { text: match.description || arr(g.bullets).join('\n'), added: match.description ? 0 : arr(g.bullets).length }
        : addLines(match.description, arr(g.bullets));
      match.description = res.text;
      if (filled || res.added) updated++;
    } else {
      next.projects.push({ title: g.title, techStack: g.techStack || '', link: g.link || '', description: arr(g.bullets).join('\n') });
      added++;
    }
  }
  const projMsg = describe('Projects', added, updated);
  if (projMsg) changes.push(projMsg);

  // Certifications / achievements: add new ones by name
  const newCerts = arr(gen.certifications).filter((c) => !next.certifications.some((x) => sameName(x.name, c.name)));
  if (newCerts.length) {
    next.certifications.push(...newCerts.map((c) => ({ name: c.name, issuer: c.issuer || '', date: c.date || '', link: '' })));
    changes.push(`Certifications (+${newCerts.length})`);
  }
  const newAch = arr(gen.achievements).filter((a) => !next.achievements.some((x) => sameName(x.title, a.title)));
  if (newAch.length) {
    next.achievements.push(...newAch.map((a) => ({ title: a.title, description: a.description || '', date: '' })));
    changes.push(`Achievements (+${newAch.length})`);
  }

  return { next, changes, alternativeSummary };
}

// ---------------------------------------------------------------------------
// Import merge (old PDF resume → this resume). Fill-empty only: nothing the
// student already wrote is replaced. `sections` limits what is merged.
// ---------------------------------------------------------------------------
export const IMPORT_SECTIONS = ['personalInfo', 'summary', 'education', 'experience', 'projects', 'skills', 'certifications', 'achievements', 'languages', 'hobbies'];

export function mergeImported(resume, data, sections = IMPORT_SECTIONS) {
  const want = new Set(sections);
  const gen = {
    summary: want.has('summary') ? data.summary : '',
    skills: want.has('skills') ? data.skills : [],
    experience: want.has('experience') ? data.experience : [],
    projects: want.has('projects') ? data.projects : [],
    certifications: want.has('certifications') ? data.certifications : [],
    achievements: want.has('achievements') ? data.achievements : [],
  };
  const { next, changes, alternativeSummary } = mergeAIContent(resume, gen, { fillOnly: true });

  if (want.has('personalInfo')) {
    const pi = { ...next.personalInfo };
    const filled = [];
    for (const [k, v] of Object.entries(data.personalInfo || {})) {
      if (v && !String(pi[k] || '').trim()) { pi[k] = v; filled.push(k); }
    }
    next.personalInfo = pi;
    if (filled.length) changes.unshift(`Contact details (${filled.length} filled)`);
  }
  if (want.has('education')) {
    const edu = arr(next.education).map((e) => ({ ...e }));
    let added = 0;
    for (const e of arr(data.education)) {
      const match = edu.find((x) => sameName(x.institution, e.institution) && (!x.degree || !e.degree || sameName(x.degree, e.degree)));
      if (match) fillEmpty(match, e, ['degree', 'branch', 'score', 'scoreType', 'startDate', 'endDate', 'backlogs']);
      else { edu.push({ current: false, description: '', backlogs: '', ...e }); added++; }
    }
    next.education = edu;
    if (added) changes.push(`Education (+${added})`);
  }
  if (want.has('languages')) {
    const have = arr(next.languages);
    const add = arr(data.languages).filter((l) => !have.some((h) => lc(h).startsWith(lc(l).split(' ')[0])));
    if (add.length) { next.languages = [...have, ...add]; changes.push(`Languages (+${add.length})`); }
  }
  if (want.has('hobbies')) {
    const have = toList(next.hobbies);
    const add = arr(data.hobbies).filter((h) => !have.some((x) => lc(x) === lc(h)));
    if (add.length) { next.hobbies = [...have, ...add].join(', '); changes.push(`Hobbies (+${add.length})`); }
  }
  return { next, changes, alternativeSummary };
}
