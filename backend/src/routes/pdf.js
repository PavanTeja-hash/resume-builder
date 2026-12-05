import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { db } from '../db/index.js';
import { resumes } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';
import { generateResumeHTML, generateCoverLetterHTML } from '../templates/index.js';
import { renderPdf } from '../services/pdf.js';

const router = Router();

// Accept { resumeData: {...} } or the resume object itself as the body
const resumeFromBody = (body) => {
  if (!body || typeof body !== 'object') return null;
  if (body.resumeData && typeof body.resumeData === 'object') return body.resumeData;
  if (body.personalInfo || body.personal_info || body.templateId || body.education) return body;
  return null;
};

const safeFileName = (name) =>
  `${String(name || 'resume').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_') || 'resume'}_Resume.pdf`;

// POST /api/pdf/generate — returns a one-page A4 PDF (application/pdf)
router.post('/generate', authenticateToken, async (req, res) => {
  try {
    let resumeData;
    const { resumeId } = req.body || {};

    if (resumeId) {
      const [dbResume] = await db
        .select()
        .from(resumes)
        .where(and(eq(resumes.id, resumeId), eq(resumes.userId, req.user.id)));
      if (!dbResume) {
        return res.status(404).json({ error: 'Resume not found' });
      }
      resumeData = dbResume;
    } else {
      resumeData = resumeFromBody(req.body);
    }

    if (!resumeData) {
      return res.status(400).json({ error: 'Resume data required' });
    }

    const html = generateResumeHTML(resumeData);
    const { pdf, fit } = await renderPdf(html);
    const p = resumeData.personalInfo || resumeData.personal_info || {};

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${safeFileName(p.fullName)}"`,
      'Content-Length': pdf.length,
      'X-Resume-Scale': fit ? String(fit.scale) : '1',
      'X-Resume-Overflow': fit?.overflow ? '1' : '0',
      'Access-Control-Expose-Headers': 'Content-Disposition, X-Resume-Scale, X-Resume-Overflow',
    });
    res.send(pdf);
  } catch (err) {
    if (err.code === 'NO_BROWSER') {
      return res.status(503).json({ error: err.message, fallback: 'print' });
    }
    console.error('PDF generation error:', err);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

// POST /api/pdf/preview — get HTML preview
router.post('/preview', authenticateToken, (req, res) => {
  try {
    const resumeData = resumeFromBody(req.body);
    if (!resumeData) {
      return res.status(400).json({ error: 'Resume data required' });
    }
    res.json({ html: generateResumeHTML(resumeData) });
  } catch (err) {
    console.error('Preview error:', err);
    res.status(500).json({ error: 'Failed to generate preview' });
  }
});

// POST /api/pdf/cover-letter  { letter, personalInfo?, company?, resumeId? } — one-page A4 letter PDF
router.post('/cover-letter', authenticateToken, async (req, res) => {
  try {
    const letter = typeof req.body?.letter === 'string' ? req.body.letter.slice(0, 20000) : '';
    if (letter.trim().length < 20) return res.status(400).json({ error: 'Write or generate the letter first.' });
    let personalInfo = req.body?.personalInfo && typeof req.body.personalInfo === 'object' ? req.body.personalInfo : null;
    if (!personalInfo && req.body?.resumeId) {
      const [r] = await db.select({ personalInfo: resumes.personalInfo }).from(resumes)
        .where(and(eq(resumes.id, req.body.resumeId), eq(resumes.userId, req.user.id)));
      personalInfo = r?.personalInfo || {};
    }
    const html = generateCoverLetterHTML({ letter, personalInfo: personalInfo || {}, company: String(req.body?.company || '').slice(0, 120) });
    const { pdf } = await renderPdf(html);
    const name = (personalInfo?.fullName || 'Cover').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_') || 'Cover';
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${name}_Cover_Letter.pdf"`,
      'Content-Length': pdf.length,
    });
    res.send(pdf);
  } catch (err) {
    if (err.code === 'NO_BROWSER') return res.status(503).json({ error: err.message, fallback: 'print' });
    console.error('Cover letter PDF error:', err);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

export default router;
