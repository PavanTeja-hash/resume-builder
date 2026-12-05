import { Router } from 'express';
import { and, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { resumes } from '../db/schema.js';
import { generateResumeHTML } from '../templates/index.js';
import { renderPdf } from '../services/pdf.js';

// Public, read-only resume links (/r/:slug). Only resumes the student has
// switched to public are served, and only their rendered content — never ids,
// emails of other users or any other column.
const router = Router();
const SLUG = /^[A-Za-z0-9_-]{8,32}$/;

const findPublic = async (slug) => {
  if (!SLUG.test(slug || '')) return null;
  const [r] = await db.select().from(resumes).where(and(eq(resumes.shareSlug, slug), eq(resumes.isPublic, true)));
  return r || null;
};

const noIndex = (res) => res.set('X-Robots-Tag', 'noindex, nofollow');

// GET /api/public/resumes/:slug → { name, html }
router.get('/resumes/:slug', async (req, res) => {
  noIndex(res);
  try {
    const r = await findPublic(req.params.slug);
    if (!r) return res.status(404).json({ error: 'This resume link is private or no longer exists.' });
    res.set('Cache-Control', 'no-store');
    res.json({ name: r.personalInfo?.fullName || 'Resume', html: generateResumeHTML(r) });
  } catch (err) {
    console.error('Public resume error:', err);
    res.status(500).json({ error: 'Could not load this resume' });
  }
});

// GET /api/public/resumes/:slug/pdf → PDF download
router.get('/resumes/:slug/pdf', async (req, res) => {
  noIndex(res);
  try {
    const r = await findPublic(req.params.slug);
    if (!r) return res.status(404).json({ error: 'This resume link is private or no longer exists.' });
    const { pdf } = await renderPdf(generateResumeHTML(r));
    const name = String(r.personalInfo?.fullName || 'resume').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_') || 'resume';
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${name}_Resume.pdf"`, 'Content-Length': pdf.length });
    res.send(pdf);
  } catch (err) {
    if (err.code === 'NO_BROWSER') return res.status(503).json({ error: 'PDF download is unavailable right now.' });
    console.error('Public PDF error:', err);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

export default router;
