import express, { Router } from 'express';
import { and, eq } from 'drizzle-orm';
import { extractText, getDocumentProxy } from 'unpdf';
import { db } from '../db/index.js';
import { resumes } from '../db/schema.js';
import { generateCoverLetter, generateInterviewQuestions, parseResumeText } from '../services/aiTools.js';
import { authenticateToken } from '../middleware/auth.js';
import { generateResumeContent, enhanceBullet, generateProjectDescription, suggestSkills } from '../services/ai.js';
import { getJobRoles, getSkillsForRole } from '../utils/jobRoles.js';

const router = Router();

// GET /api/ai/job-roles — get all job roles (no auth needed)
router.get('/job-roles', (req, res) => {
  const roles = getJobRoles();
  res.json({ roles });
});

// GET /api/ai/skills/:role — get skills for a role (no auth needed)
router.get('/skills/:role', (req, res) => {
  const skills = getSkillsForRole(decodeURIComponent(req.params.role));
  if (skills.length === 0) {
    return res.status(404).json({ error: 'Role not found' });
  }
  res.json({ skills });
});

// POST /api/ai/generate — generate resume content from free text
router.post('/generate', authenticateToken, async (req, res) => {
  try {
    const { freeText, selectedRole, skills, existing } = req.body;

    if (!freeText || typeof freeText !== 'string' || freeText.trim().length < 20) {
      return res.status(400).json({
        error: 'Please provide at least a few sentences about yourself for the AI to work with.',
      });
    }

    const skillNames = Array.isArray(skills) ? skills.filter((s) => typeof s === 'string') : [];
    const result = await generateResumeContent(freeText.slice(0, 4000), selectedRole, skillNames, existing || {});
    res.json({ generated: result });
  } catch (err) {
    console.error('AI generation error:', err);
    res.status(500).json({ error: 'AI generation failed. Please try again.' });
  }
});

// POST /api/ai/enhance — enhance a single bullet point
router.post('/enhance', authenticateToken, async (req, res) => {
  try {
    const { text, kind } = req.body;

    if (!text || typeof text !== 'string' || text.trim().length < 5) {
      return res.status(400).json({ error: 'Please provide text to enhance.' });
    }

    const result = await enhanceBullet(text.slice(0, 3000), typeof kind === 'string' ? kind : 'bullets');
    res.json(result);
  } catch (err) {
    console.error('AI enhance error:', err);
    res.status(500).json({ error: 'Enhancement failed. Please try again.' });
  }
});

// POST /api/ai/project-description — write project bullets from guided answers
router.post('/project-description', authenticateToken, async (req, res) => {
  try {
    const { title, techStack, problem, built, impact, extra } = req.body || {};
    const answers = [problem, built, impact, extra].filter((a) => typeof a === 'string' && a.trim());
    if (!answers.length) {
      return res.status(400).json({ error: 'Answer at least one question about your project.' });
    }
    const clip = (v) => (typeof v === 'string' ? v.slice(0, 1000) : '');
    const result = await generateProjectDescription({
      title: clip(title), techStack: clip(techStack), problem: clip(problem),
      built: clip(built), impact: clip(impact), extra: clip(extra),
    });
    res.json(result);
  } catch (err) {
    console.error('AI project description error:', err);
    res.status(500).json({ error: 'Could not write the description. Please try again.' });
  }
});

// POST /api/ai/suggest-skills — AI skill suggestions based on role, projects and experience
router.post('/suggest-skills', authenticateToken, async (req, res) => {
  try {
    const { role, skills, projects, experience } = req.body || {};
    const result = await suggestSkills({
      role: typeof role === 'string' ? role : '',
      skills: Array.isArray(skills) ? skills.filter((s) => typeof s === 'string') : [],
      projects: Array.isArray(projects) ? projects.slice(0, 10) : [],
      experience: Array.isArray(experience) ? experience.slice(0, 10) : [],
    });
    res.json(result);
  } catch (err) {
    console.error('AI suggest skills error:', err);
    res.status(500).json({ error: 'Could not suggest skills. Please try again.' });
  }
});

// Loads one of the caller's resumes, or null
const ownResume = async (req, id) => {
  if (!id || typeof id !== 'string') return null;
  const [r] = await db.select().from(resumes).where(and(eq(resumes.id, id), eq(resumes.userId, req.user.id)));
  return r || null;
};
const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

// POST /api/ai/cover-letter  { resumeId, jd?, company?, role? }
router.post('/cover-letter', authenticateToken, async (req, res) => {
  try {
    const resume = await ownResume(req, req.body?.resumeId);
    if (!resume) return res.status(404).json({ error: 'Resume not found' });
    const out = await generateCoverLetter(resume, {
      jd: clip(req.body?.jd, 4000), company: clip(req.body?.company, 120), role: clip(req.body?.role, 120),
    });
    res.json(out);
  } catch (err) {
    console.error('Cover letter error:', err);
    res.status(500).json({ error: 'Could not write the cover letter. Please try again.' });
  }
});

// POST /api/ai/interview-prep  { resumeId }
router.post('/interview-prep', authenticateToken, async (req, res) => {
  try {
    const resume = await ownResume(req, req.body?.resumeId);
    if (!resume) return res.status(404).json({ error: 'Resume not found' });
    res.json(await generateInterviewQuestions(resume));
  } catch (err) {
    console.error('Interview prep error:', err);
    res.status(500).json({ error: 'Could not prepare questions. Please try again.' });
  }
});

// POST /api/ai/import  (body: the PDF file itself, Content-Type: application/pdf)
// Returns structured fields for the student to REVIEW; nothing is saved here.
router.post('/import', authenticateToken, express.raw({ type: 'application/pdf', limit: '5mb' }), async (req, res) => {
  try {
    const buf = req.body;
    if (!Buffer.isBuffer(buf) || buf.length < 5 || buf.subarray(0, 4).toString('latin1') !== '%PDF') {
      return res.status(400).json({ error: 'Please upload a PDF file (max 5 MB).' });
    }
    let text = '';
    try {
      const pdf = await getDocumentProxy(new Uint8Array(buf));
      text = (await extractText(pdf, { mergePages: true })).text || '';
    } catch {
      return res.status(400).json({ error: 'That PDF could not be read. Is it password-protected or damaged?' });
    }
    if (text.replace(/\s+/g, '').length < 40) {
      return res.status(400).json({ error: 'This PDF has no readable text (it may be a scanned image). Try a PDF exported from Word or Google Docs.' });
    }
    res.json(await parseResumeText(text));
  } catch (err) {
    console.error('Import error:', err);
    res.status(500).json({ error: 'Could not import that resume. Please try again.' });
  }
});

export default router;
