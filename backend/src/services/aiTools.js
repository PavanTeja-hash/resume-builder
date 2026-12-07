// AI tools beyond the core builder: tailor-to-job, cover letter, interview
// prep and old-resume import. All use the same Groq → Gemini chain as ai.js,
// and every one has a safe non-AI path.
import { callLLM, parseJSON, str, strList, ym, objList, sanitizeGenerated, RESUME_SYSTEM_PROMPT } from './ai.js';
import { keywordsIn, hasWord, resumePlainText } from '../utils/keywords.js';

const lc = (s) => String(s || '').toLowerCase();
const splitLines = (t) => String(t || '').split(/\r?\n/).map((l) => l.replace(/^\s*[-•*–·]\s*/, '').trim()).filter(Boolean);
const entryLines = (e) => {
  const out = [];
  for (const l of [...splitLines(e.description), ...(Array.isArray(e.bullets) ? e.bullets.map(String) : [])]) {
    if (!out.some((x) => lc(x) === lc(l))) out.push(l);
  }
  return out;
};
const skillNames = (r) => (Array.isArray(r.skills) ? r.skills.flatMap((s) => (typeof s === 'string' ? [s] : s?.items || [])) : []);

// ---------------------------------------------------------------------------
// Tailor to a job description
// ---------------------------------------------------------------------------
const TAILOR_PROMPT = `You tailor a student's resume to one job description.
Rewrite each item so it reads strongly for this job, reusing the job description's wording ONLY where the original item already supports it.
Hard rules: never add a tool, language, framework, skill, company, number or result that is not in the original item or the student's skill list. Keep facts identical.
Bullets: one line, max ~25 words, action verb first. The summary (id "s") stays a 2-3 sentence profile that starts with who the student is (e.g. "Final-year CSE student who…"), never a bullet.
Return JSON {"items":[{"id":"...","text":"..."}]} containing every id exactly once.`;

// Returns { summary, experience, projects, changed, provider } or throws { code: 'AI_UNAVAILABLE' }
export async function tailorResume(resume, jd, { company = '', role = '' } = {}) {
  const items = [];
  if (String(resume.summary || '').trim()) items.push({ id: 's', text: String(resume.summary).trim() });
  (resume.experience || []).forEach((e, i) => entryLines(e).forEach((t, j) => items.push({ id: `e${i}.${j}`, text: t })));
  (resume.projects || []).forEach((p, i) => entryLines(p).forEach((t, j) => items.push({ id: `p${i}.${j}`, text: t })));
  if (!items.length) {
    const err = new Error('Add a summary or some project or experience points first. There is nothing to tailor yet.');
    err.code = 'NOTHING_TO_TAILOR';
    throw err;
  }

  const user = `Job: ${role || 'not given'}${company ? ` at ${company}` : ''}
Job description:
"""
${String(jd).slice(0, 3500)}
"""
Student's skills: ${skillNames(resume).join(', ') || 'none listed'}
Items:
${JSON.stringify(items.slice(0, 45))}`;

  const res = await callLLM({ task: 'tailor', system: TAILOR_PROMPT, user, json: true, maxTokens: 3000, temperature: 0.4 });
  if (!res) {
    const err = new Error('This service is busy right now, so your resume was not tailored. Please try again in a minute.');
    err.code = 'AI_UNAVAILABLE';
    throw err;
  }
  let parsed = null;
  try { parsed = parseJSON(res.text); } catch { /* handled below */ }
  const byId = new Map(objList(parsed?.items, 60).map((x) => [String(x.id), str(x.text, 700)]));

  // Guard: a rewrite that mentions any known skill/tool the student never had is rejected
  const allowed = resumePlainText(resume);
  let changed = 0;
  const pick = (id, original) => {
    const t = byId.get(id);
    if (!t) return original;
    const invented = keywordsIn(t).filter((k) => !hasWord(allowed, k));
    if (invented.length) {
      console.warn(`[AI] tailor: kept original for ${id} (would add: ${invented.join(', ')})`);
      return original;
    }
    if (t.trim() !== original.trim()) changed++;
    return t;
  };

  const summary = items[0]?.id === 's' ? pick('s', items[0].text) : resume.summary || '';
  const rewrite = (list, prefix) => (list || []).map((e, i) => ({
    ...e,
    description: entryLines(e).map((t, j) => pick(`${prefix}${i}.${j}`, t)).join('\n'),
    bullets: [],
  }));
  return { summary, experience: rewrite(resume.experience, 'e'), projects: rewrite(resume.projects, 'p'), changed, provider: res.provider };
}

// ---------------------------------------------------------------------------
// Cover letter
// ---------------------------------------------------------------------------
const COVER_PROMPT = `You write cover letters for Indian college students applying for their first job or internship.
Write 3 short paragraphs (220-320 words total): why this role/company, 2-3 concrete proofs from the resume (projects, internships, results), and a confident close.
Use ONLY facts from the resume. Never invent experience, numbers or skills. Natural, warm, professional English; no clichés like "I am writing to express".
Start with "Dear Hiring Manager," and end with "Sincerely," and the student's name on the next line. Return only the letter text.`;

function resumeBrief(r) {
  const p = r.personalInfo || r.personal_info || {};
  const edu = (r.education || [])[0];
  return [
    `Name: ${p.fullName || ''}`,
    `Target role: ${r.selectedRole || r.selected_role || ''}`,
    edu && `Education: ${[edu.degree, edu.branch, edu.institution].filter(Boolean).join(', ')}${edu.score ? ` (${edu.scoreType || 'CGPA'} ${edu.score})` : ''}`,
    r.summary && `Summary: ${r.summary}`,
    `Skills: ${skillNames(r).join(', ')}`,
    ...(r.experience || []).map((e) => `Experience: ${e.role || e.position || ''} at ${e.company || ''} — ${entryLines(e).join('; ')}`),
    ...(r.projects || []).map((x) => `Project: ${x.title || x.name || ''} (${x.techStack || ''}) — ${entryLines(x).join('; ')}`),
    ...(r.achievements || []).map((a) => `Achievement: ${a.title || ''} ${a.description || ''}`),
    ...(r.certifications || []).map((c) => `Certification: ${c.name || ''} ${c.issuer ? `(${c.issuer})` : ''}`),
  ].filter(Boolean).join('\n').slice(0, 5000);
}

export async function generateCoverLetter(resume, { jd = '', company = '', role = '' } = {}) {
  const p = resume.personalInfo || resume.personal_info || {};
  const name = p.fullName || 'Your Name';
  const user = `Company: ${company || 'not given'}
Role: ${role || resume.selectedRole || 'not given'}
Job description: ${String(jd).slice(0, 3000) || 'not given'}

Resume:
${resumeBrief(resume)}`;
  const res = await callLLM({ task: 'cover-letter', system: COVER_PROMPT, user, maxTokens: 1400, temperature: 0.6 });
  // 320 words is ~2,200 characters; the cap keeps this from being used as a general text generator
  if (res?.text) return { letter: res.text.replace(/^```\w*\n?|```$/g, '').trim().slice(0, 4000), provider: res.provider };

  // Fallback: a plain, fact-only template the student can edit
  const proj = (resume.projects || [])[0];
  const exp = (resume.experience || [])[0];
  const skills = skillNames(resume).slice(0, 5).join(', ');
  const target = role || resume.selectedRole || 'this role';
  const letter = [
    'Dear Hiring Manager,',
    '',
    `I would like to apply for the ${target} position${company ? ` at ${company}` : ''}. ${resume.summary || ''}`.trim(),
    '',
    [
      exp && `During my time as ${exp.role || 'an intern'} at ${exp.company}, I ${lc(entryLines(exp)[0] || 'worked on real projects').replace(/\.$/, '')}.`,
      proj && `In my project ${proj.title}${proj.techStack ? ` (${proj.techStack})` : ''}, I ${lc(entryLines(proj)[0] || 'built the core features').replace(/\.$/, '')}.`,
      skills && `I am comfortable with ${skills}.`,
    ].filter(Boolean).join(' '),
    '',
    `I would welcome the chance to discuss how I can contribute${company ? ` to ${company}` : ''}. Thank you for your time and consideration.`,
    '',
    'Sincerely,',
    name,
  ].join('\n');
  return { letter, provider: 'fallback' };
}

// ---------------------------------------------------------------------------
// Interview prep
// ---------------------------------------------------------------------------
const INTERVIEW_PROMPT = `You are a campus placement interview coach in India.
From the student's resume, write the 10 questions an interviewer is most likely to ask THIS student: about 4 on their own projects/internships, 4 technical on skills they listed, 2 HR.
Each hint: 1-2 short sentences on what a strong answer covers, pointing to specifics from their resume. Never assume skills they did not list.
Return JSON {"questions":[{"q":"","hint":"","type":"Project|Technical|HR"}]}.`;

export async function generateInterviewQuestions(resume) {
  const res = await callLLM({ task: 'interview-prep', system: INTERVIEW_PROMPT, user: resumeBrief(resume), json: true, maxTokens: 2200, temperature: 0.5 });
  if (res) {
    try {
      const qs = objList(parseJSON(res.text)?.questions, 12)
        .map((x) => ({ q: str(x.q, 300), hint: str(x.hint, 500), type: ['Project', 'Technical', 'HR'].includes(x.type) ? x.type : 'Technical' }))
        .filter((x) => x.q);
      if (qs.length >= 5) return { questions: qs.slice(0, 10), provider: res.provider };
    } catch { /* fall back */ }
  }
  // Fallback: built from the resume's own projects and skills
  const qs = [];
  for (const p of (resume.projects || []).slice(0, 3)) {
    qs.push({ type: 'Project', q: `Walk me through ${p.title || p.name}. What was your exact role?`, hint: 'Cover the problem, your part, the tech choices and one result. Keep it under 2 minutes.' });
  }
  for (const e of (resume.experience || []).slice(0, 1)) {
    qs.push({ type: 'Project', q: `What did you learn during your time at ${e.company}?`, hint: 'Pick one real task, what was hard about it, and how you handled it.' });
  }
  for (const s of skillNames(resume).slice(0, 4)) {
    qs.push({ type: 'Technical', q: `How have you used ${s}, and what are its main strengths and limits?`, hint: `Tie it to where ${s} appears in your projects; mention one trade-off.` });
  }
  qs.push({ type: 'HR', q: 'Tell me about yourself.', hint: 'Present → past → future: what you study, your best project or internship, and why this role.' });
  qs.push({ type: 'HR', q: 'Why should we hire you?', hint: 'Match two of your proven strengths to what the role needs; give one example for each.' });
  return { questions: qs.slice(0, 10), provider: 'fallback' };
}

// ---------------------------------------------------------------------------
// Import an old resume (plain text extracted from a PDF)
// ---------------------------------------------------------------------------
const IMPORT_PROMPT = `${RESUME_SYSTEM_PROMPT}
You convert the text of an existing resume into structured fields. Copy facts exactly; do not rewrite or invent. Keep bullets as written (one per array item).`;

// Many resumes print the name in capitals ("RAVI KUMAR"); store it as "Ravi Kumar"
function niceName(name) {
  const n = String(name || '').trim();
  if (!n || n !== n.toUpperCase() || !/[A-Z]/.test(n)) return n;
  return n.toLowerCase().replace(/(^|[\s.'-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
}

export async function parseResumeText(text) {
  const clipped = String(text).slice(0, 9000);
  const user = `Resume text:
"""
${clipped}
"""

JSON shape:
{"personalInfo":{"fullName":"","email":"","phone":"","location":"","linkedin":"","github":"","portfolio":""},"summary":"","education":[{"institution":"","degree":"","branch":"","score":"","scoreType":"CGPA|Percentage|GPA","startDate":"","endDate":"","backlogs":""}],"experience":[{"company":"","role":"","location":"","startDate":"","endDate":"","current":false,"bullets":[""]}],"projects":[{"title":"","techStack":"","link":"","bullets":[""]}],"skills":[""],"certifications":[{"name":"","issuer":"","date":""}],"achievements":[{"title":"","description":""}],"languages":[""],"hobbies":[""]}`;

  const regex = regexContact(clipped);
  const res = await callLLM({ task: 'import', system: IMPORT_PROMPT, user, json: true, maxTokens: 3500, temperature: 0.1 });
  let raw = null;
  if (res) { try { raw = parseJSON(res.text); } catch { raw = null; } }
  if (!raw) {
    return {
      data: { personalInfo: regex, skills: keywordsIn(clipped).map(titleCase), education: [], experience: [], projects: [], certifications: [], achievements: [], languages: [], hobbies: [], summary: '' },
      provider: 'fallback',
    };
  }
  const gen = sanitizeGenerated(raw);
  const pi = raw.personalInfo || {};
  // Contact details are facts: use the model's value only if it is really in the
  // PDF (models sometimes "fix" a name's spelling). Otherwise use what we read directly.
  const flat = (v) => String(v || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const digits = (v) => String(v || '').replace(/\D/g, '');
  const source = flat(clipped);
  const sourceDigits = digits(clipped);
  const verbatim = (v, fallback) => (v && source.includes(flat(v)) ? v : (fallback || ''));
  const verbatimPhone = (v, fallback) => (v && digits(v).length >= 8 && sourceDigits.includes(digits(v)) ? v : (fallback || ''));
  const data = {
    personalInfo: {
      fullName: niceName(verbatim(str(pi.fullName, 120), regex.fullName) || str(pi.fullName, 120)),
      email: verbatim(str(pi.email, 200), regex.email),
      phone: verbatimPhone(str(pi.phone, 40), regex.phone),
      location: str(pi.location, 120),
      linkedin: str(pi.linkedin, 200) || regex.linkedin,
      github: str(pi.github, 200) || regex.github,
      portfolio: str(pi.portfolio, 200),
    },
    summary: gen.summary,
    education: objList(raw.education).map((e) => ({
      institution: str(e.institution, 200), degree: str(e.degree, 120), branch: str(e.branch, 160),
      score: str(e.score, 20), scoreType: ['CGPA', 'Percentage', 'GPA'].includes(e.scoreType) ? e.scoreType : (/%/.test(e.score || '') ? 'Percentage' : 'CGPA'),
      startDate: ym(e.startDate), endDate: ym(e.endDate), backlogs: str(String(e.backlogs ?? ''), 10), current: false, description: '',
    })).filter((e) => e.institution || e.degree),
    experience: gen.experience,
    projects: gen.projects,
    skills: gen.skills,
    certifications: gen.certifications,
    achievements: gen.achievements,
    languages: strList(raw.languages, 10),
    hobbies: strList(raw.hobbies, 12),
  };
  return { data, provider: res.provider };
}

const titleCase = (s) => s.replace(/\b[a-z]/g, (c) => c.toUpperCase());

function regexContact(text) {
  const email = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0] || '';
  const phone = text.match(/(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/)?.[0] || '';
  const linkedin = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[\w-]+/i)?.[0] || '';
  const github = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[\w-]+/i)?.[0] || '';
  const firstLine = text.split(/\r?\n/).map((l) => l.trim()).find((l) => /^[A-Za-z][A-Za-z .]{2,40}$/.test(l)) || '';
  return { fullName: firstLine, email, phone, location: '', linkedin, github, portfolio: '' };
}
