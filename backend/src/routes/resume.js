import { Router } from 'express';
import crypto from 'crypto';
import { tailorResume } from '../services/aiTools.js';
import { db } from '../db/index.js';
import { resumes } from '../db/schema.js';
import { eq, and, desc } from 'drizzle-orm';
import { authenticateToken } from '../middleware/auth.js';
import { serverAtsScore } from '../utils/serverAts.js';
import { templateMeta } from '../templates/index.js';

const TEMPLATE_IDS = new Set(templateMeta.map((t) => t.id));
const validTemplate = (id) => typeof id === 'string' && TEMPLATE_IDS.has(id);

const router = Router();

// All resume routes require authentication
router.use(authenticateToken);

// GET /api/resumes — list all resumes for current user
router.get('/', async (req, res) => {
  try {
    const userResumes = await db
      .select()
      .from(resumes)
      .where(eq(resumes.userId, req.user.id))
      .orderBy(desc(resumes.updatedAt));

    res.json({ resumes: userResumes });
  } catch (err) {
    console.error('List resumes error:', err);
    res.status(500).json({ error: 'Failed to fetch resumes' });
  }
});

// GET /api/resumes/:id — get a single resume
router.get('/:id', async (req, res) => {
  try {
    const [resume] = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, req.params.id), eq(resumes.userId, req.user.id)));

    if (!resume) {
      return res.status(404).json({ error: 'Resume not found' });
    }

    res.json({ resume });
  } catch (err) {
    console.error('Get resume error:', err);
    res.status(500).json({ error: 'Failed to fetch resume' });
  }
});

// POST /api/resumes — create a new resume
router.post('/', async (req, res) => {
  try {
    const { title, templateId } = req.body || {};

    const [newResume] = await db
      .insert(resumes)
      .values({
        userId: req.user.id,
        title: title || 'Untitled Resume',
        templateId: validTemplate(templateId) ? templateId : 'classic-latex',
      })
      .returning();

    res.status(201).json({ resume: newResume });
  } catch (err) {
    console.error('Create resume error:', err);
    res.status(500).json({ error: 'Failed to create resume' });
  }
});

// PUT /api/resumes/:id — update a resume (save draft)
router.put('/:id', async (req, res) => {
  try {
    // Verify ownership (the full row is also needed to score the result)
    const [existing] = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, req.params.id), eq(resumes.userId, req.user.id)));

    if (!existing) {
      return res.status(404).json({ error: 'Resume not found' });
    }

    const allowedFields = [
      'title', 'templateId', 'isComplete', 'personalInfo', 'education',
      'experience', 'projects', 'selectedRole', 'skills', 'certifications',
      'achievements', 'languages', 'hobbies', 'freeText', 'aiGeneratedContent',
      'summary', 'sectionOrder', 'coverLetter',
    ]; // atsScore is NOT accepted from the client: the server computes it below

    // Map camelCase to snake_case for DB
    const fieldMap = {
      title: 'title',
      templateId: 'template_id',
      isComplete: 'is_complete',
      personalInfo: 'personal_info',
      education: 'education',
      experience: 'experience',
      projects: 'projects',
      selectedRole: 'selected_role',
      skills: 'skills',
      certifications: 'certifications',
      achievements: 'achievements',
      languages: 'languages',
      hobbies: 'hobbies',
      freeText: 'free_text',
      aiGeneratedContent: 'ai_generated_content',
      summary: 'summary',
      sectionOrder: 'section_order',
      coverLetter: 'cover_letter',
    };

    const updateData = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }
    if (updateData.templateId !== undefined && !validTemplate(updateData.templateId)) {
      return res.status(400).json({ error: 'Unknown template.' });
    }
    if (typeof updateData.coverLetter === 'string') updateData.coverLetter = updateData.coverLetter.slice(0, 20000);
    // hobbies is a TEXT column: store lists as "a, b, c"
    if (Array.isArray(updateData.hobbies)) {
      updateData.hobbies = updateData.hobbies.map((h) => String(h).trim()).filter(Boolean).join(', ');
    }
    updateData.updatedAt = new Date();

    // Score the resume as it will be after this save (stored row + incoming fields)
    updateData.atsScore = serverAtsScore({ ...existing, ...updateData });

    const [updated] = await db
      .update(resumes)
      .set(updateData)
      .where(eq(resumes.id, existing.id))
      .returning();

    res.json({ resume: updated });
  } catch (err) {
    console.error('Update resume error:', err);
    res.status(500).json({ error: 'Failed to save resume' });
  }
});

// DELETE /api/resumes/:id — delete a resume
router.delete('/:id', async (req, res) => {
  try {
    const [deleted] = await db
      .delete(resumes)
      .where(and(eq(resumes.id, req.params.id), eq(resumes.userId, req.user.id)))
      .returning({ id: resumes.id });

    if (!deleted) {
      return res.status(404).json({ error: 'Resume not found' });
    }

    res.json({ message: 'Resume deleted successfully' });
  } catch (err) {
    console.error('Delete resume error:', err);
    res.status(500).json({ error: 'Failed to delete resume' });
  }
});

// POST /api/resumes/:id/duplicate — duplicate a resume
router.post('/:id/duplicate', async (req, res) => {
  try {
    const [original] = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, req.params.id), eq(resumes.userId, req.user.id)));

    if (!original) {
      return res.status(404).json({ error: 'Resume not found' });
    }

    const { id, createdAt, updatedAt, shareSlug, isPublic, ...resumeData } = original;
    const [duplicate] = await db
      .insert(resumes)
      .values({
        ...resumeData,
        title: `${original.title} (Copy)`.slice(0, 255),
      })
      .returning();

    res.status(201).json({ resume: duplicate });
  } catch (err) {
    console.error('Duplicate resume error:', err);
    res.status(500).json({ error: 'Failed to duplicate resume' });
  }
});

// PUT /api/resumes/:id/share  { isPublic: boolean } — turn the public link on/off
router.put('/:id/share', async (req, res) => {
  try {
    const [existing] = await db
      .select({ id: resumes.id, shareSlug: resumes.shareSlug })
      .from(resumes)
      .where(and(eq(resumes.id, req.params.id), eq(resumes.userId, req.user.id)));
    if (!existing) return res.status(404).json({ error: 'Resume not found' });

    const isPublic = req.body?.isPublic === true;
    // Random, unguessable slug (never derived from the student's name); kept when turned off
    const shareSlug = existing.shareSlug || crypto.randomBytes(9).toString('base64url');
    const [updated] = await db
      .update(resumes)
      .set({ isPublic, shareSlug })
      .where(eq(resumes.id, existing.id))
      .returning({ isPublic: resumes.isPublic, shareSlug: resumes.shareSlug });
    res.json(updated);
  } catch (err) {
    console.error('Share resume error:', err);
    res.status(500).json({ error: 'Could not update sharing' });
  }
});

// POST /api/resumes/:id/tailor  { jd, company?, role? } — creates a NEW tailored copy; the original is never edited
router.post('/:id/tailor', async (req, res) => {
  try {
    const jd = String(req.body?.jd || '').trim();
    const company = String(req.body?.company || '').trim().slice(0, 120);
    const role = String(req.body?.role || '').trim().slice(0, 120);
    if (jd.length < 30) return res.status(400).json({ error: 'Paste the job description first (at least a few lines).' });

    const [original] = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, req.params.id), eq(resumes.userId, req.user.id)));
    if (!original) return res.status(404).json({ error: 'Resume not found' });

    const tailored = await tailorResume(original, jd, { company, role });
    const { id, createdAt, updatedAt, shareSlug, isPublic, ...copy } = original;
    const label = company || role || 'Tailored';
    const [created] = await db
      .insert(resumes)
      .values({
        ...copy,
        title: `${original.title} – ${label}`.slice(0, 255),
        summary: tailored.summary,
        experience: tailored.experience,
        projects: tailored.projects,
        // skills are copied untouched: tailoring never adds skills
        aiGeneratedContent: { ...(original.aiGeneratedContent || {}), tailoredFor: { company, role, at: new Date().toISOString() } },
        coverLetter: null,
        atsScore: null,
      })
      .returning();
    res.status(201).json({ resume: created, changed: tailored.changed, provider: tailored.provider });
  } catch (err) {
    if (err.code === 'AI_UNAVAILABLE') return res.status(503).json({ error: err.message });
    if (err.code === 'NOTHING_TO_TAILOR') return res.status(400).json({ error: err.message });
    console.error('Tailor resume error:', err);
    res.status(500).json({ error: 'Could not tailor the resume. Please try again.' });
  }
});

export default router;
