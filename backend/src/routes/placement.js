import { Router } from 'express';
import JSZip from 'jszip';
import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { users, resumes, colleges, drives, applications } from '../db/schema.js';
import { authenticateToken, requireRole, loadAccount, collegeKey } from '../middleware/auth.js';
import { generateResumeHTML } from '../templates/index.js';
import { renderPdf } from '../services/pdf.js';
import { jdMatchScore } from '../utils/keywords.js';
import { serverAtsScore } from '../utils/serverAts.js';

// Placement cell (TPO) + placement drives.
// Every TPO query is scoped to the TPO's own college (req.account.collegeKey).
const router = Router();
router.use(authenticateToken);

const tpo = requireRole('tpo', 'admin');
const sameCollege = sql`lower(trim(${users.college}))`;

// Resume completion: 8 equally weighted checks
export function completion(r) {
  if (!r) return 0;
  const p = r.personalInfo || {};
  const arr = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);
  const skills = arr(r.skills).flatMap((s) => (typeof s === 'string' ? [s] : s?.items || []));
  const checks = [
    p.fullName && p.email && p.phone,
    p.linkedin || p.github || p.portfolio,
    String(r.summary || '').trim().length >= 40,
    arr(r.education).some((e) => e.institution && e.score),
    arr(r.projects).some((x) => x.title && (x.description || arr(x.bullets).length)),
    arr(r.experience).length || arr(r.achievements).length || arr(r.certifications).length,
    skills.length >= 5,
    r.selectedRole,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

const branchOf = (r) => {
  const edu = (r?.education || []).find((e) => e && e.branch && !/10th|12th/i.test(e.degree || ''));
  return edu?.branch || '';
};

const safeName = (s) => String(s || 'resume').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_') || 'resume';
const csvCell = (v) => {
  const s = String(v ?? '');
  // Neutralise spreadsheet formulas, then quote
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

// ---------------------------------------------------------------------------
// TPO: students of my college
// ---------------------------------------------------------------------------
router.get('/students', tpo, async (req, res) => {
  try {
    const students = await db
      .select({ id: users.id, fullName: users.fullName, email: users.email, createdAt: users.createdAt })
      .from(users)
      .where(and(eq(users.role, 'student'), sql`${sameCollege} = ${req.account.collegeKey}`));
    if (!students.length) return res.json({ students: [] });

    const ids = students.map((s) => s.id);
    const rows = await db
      .select()
      .from(resumes)
      .where(sql`${resumes.userId} IN (${sql.join(ids.map((id) => sql`${id}`), sql`, `)})`)
      .orderBy(desc(resumes.updatedAt));
    // Each student is represented by their best resume: highest ATS score, then most recently edited.
    // Scores are recomputed here from content, so a score written by an older client can't be forged.
    const latest = new Map();
    const counts = new Map();
    for (const row of rows) {
      const r = { ...row, atsScore: serverAtsScore(row) };
      counts.set(r.userId, (counts.get(r.userId) || 0) + 1);
      const cur = latest.get(r.userId);
      if (!cur || (r.atsScore ?? -1) > (cur.atsScore ?? -1)) latest.set(r.userId, r);
    }
    res.json({
      students: students.map((s) => {
        const r = latest.get(s.id);
        return {
          id: s.id,
          fullName: s.fullName,
          email: s.email,
          branch: branchOf(r),
          targetRole: r?.selectedRole || '',
          completion: completion(r),
          atsScore: r?.atsScore ?? null,
          resumeCount: counts.get(s.id) || 0,
          updatedAt: r?.updatedAt || null,
        };
      }),
    });
  } catch (err) {
    console.error('TPO students error:', err);
    res.status(500).json({ error: 'Could not load students' });
  }
});

// ---------------------------------------------------------------------------
// TPO: college branding (logo + accent colour)
// ---------------------------------------------------------------------------
const LOGO = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/;
// The declared type is only a claim: check the decoded bytes really are that image format
export const isRealImage = (type, b64) => {
  const b = Buffer.from(b64.slice(0, 64), 'base64');
  if (type === 'png') return b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (type === 'jpeg') return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (type === 'webp') return b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP';
  return false;
};
router.put('/branding', tpo, async (req, res) => {
  try {
    const { logo, accentColor } = req.body || {};
    const update = {};
    if (logo === null || logo === '') update.logo = null;
    else if (logo !== undefined) {
      if (typeof logo === 'string' && logo.length > 280000) return res.status(400).json({ error: 'Logo is too large — keep it under 200 KB.' });
      const m = typeof logo === 'string' ? logo.match(LOGO) : null;
      if (!m || !isRealImage(m[1], m[2])) return res.status(400).json({ error: 'Logo must be a PNG, JPG or WebP image.' });
      update.logo = logo;
    }
    if (accentColor === null || accentColor === '') update.accentColor = null;
    else if (accentColor !== undefined) {
      if (!/^#[0-9a-fA-F]{6}$/.test(accentColor)) return res.status(400).json({ error: 'Accent colour must be a hex colour like #4f46e5.' });
      update.accentColor = accentColor.toLowerCase();
    }
    const [row] = await db
      .insert(colleges)
      .values({ key: req.account.collegeKey, name: req.account.college.trim(), ...update, updatedBy: req.account.id, updatedAt: new Date() })
      .onConflictDoUpdate({ target: colleges.key, set: { ...update, updatedBy: req.account.id, updatedAt: new Date() } })
      .returning();
    res.json({ branding: { name: row.name, logo: row.logo || null, accentColor: row.accentColor || null } });
  } catch (err) {
    console.error('Branding error:', err);
    res.status(500).json({ error: 'Could not save branding' });
  }
});

// ---------------------------------------------------------------------------
// Drives
// ---------------------------------------------------------------------------
// GET /drives — TPO: all drives of my college + applicant counts. Student: open drives of my college.
router.get('/drives', loadAccount, async (req, res) => {
  try {
    const key = req.account.collegeKey;
    if (!key) return res.json({ drives: [], needsCollege: true });
    const isTpo = ['tpo', 'admin'].includes(req.account.role);
    const where = isTpo
      ? eq(drives.collegeKey, key)
      : and(eq(drives.collegeKey, key), gte(drives.deadline, new Date()));
    const list = await db.select().from(drives).where(where).orderBy(drives.deadline);
    if (!list.length) return res.json({ drives: [] });

    const ids = list.map((d) => d.id);
    const inIds = sql`${applications.driveId} IN (${sql.join(ids.map((id) => sql`${id}`), sql`, `)})`;
    if (isTpo) {
      const counts = await db
        .select({ driveId: applications.driveId, n: sql`count(*)::int` })
        .from(applications).where(inIds).groupBy(applications.driveId);
      const byId = new Map(counts.map((c) => [c.driveId, c.n]));
      return res.json({ drives: list.map((d) => ({ ...d, applicants: byId.get(d.id) || 0 })) });
    }
    const mine = await db
      .select({ driveId: applications.driveId, resumeId: applications.resumeId, matchScore: applications.matchScore, createdAt: applications.createdAt })
      .from(applications).where(and(inIds, eq(applications.userId, req.account.id)));
    const byId = new Map(mine.map((a) => [a.driveId, a]));
    res.json({ drives: list.map(({ createdBy, collegeKey: _k, ...d }) => ({ ...d, application: byId.get(d.id) || null })) });
  } catch (err) {
    console.error('Drives list error:', err);
    res.status(500).json({ error: 'Could not load drives' });
  }
});

// POST /drives (TPO) { company, role, jd, deadline }
router.post('/drives', tpo, async (req, res) => {
  try {
    const company = String(req.body?.company || '').trim().slice(0, 255);
    const role = String(req.body?.role || '').trim().slice(0, 255);
    const jd = String(req.body?.jd || '').trim().slice(0, 12000);
    const deadline = new Date(req.body?.deadline);
    if (!company || !role) return res.status(400).json({ error: 'Company and role are required.' });
    if (Number.isNaN(deadline.getTime())) return res.status(400).json({ error: 'Pick a valid deadline.' });
    if (deadline < new Date()) return res.status(400).json({ error: 'The deadline must be in the future.' });
    const [d] = await db.insert(drives).values({ collegeKey: req.account.collegeKey, createdBy: req.account.id, company, role, jd, deadline }).returning();
    res.status(201).json({ drive: { ...d, applicants: 0 } });
  } catch (err) {
    console.error('Create drive error:', err);
    res.status(500).json({ error: 'Could not create the drive' });
  }
});

const myDrive = async (req) => {
  const [d] = await db.select().from(drives).where(and(eq(drives.id, req.params.id), eq(drives.collegeKey, req.account.collegeKey)));
  return d || null;
};

// DELETE /drives/:id (TPO, own college)
router.delete('/drives/:id', tpo, async (req, res) => {
  try {
    const d = await myDrive(req);
    if (!d) return res.status(404).json({ error: 'Drive not found' });
    await db.delete(drives).where(eq(drives.id, d.id));
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete drive error:', err);
    res.status(500).json({ error: 'Could not delete the drive' });
  }
});

// POST /drives/:id/apply (student) { resumeId } — snapshot of the resume is frozen for the TPO
router.post('/drives/:id/apply', loadAccount, async (req, res) => {
  try {
    if (req.account.role !== 'student') return res.status(403).json({ error: 'Only students can apply.' });
    const d = await myDrive(req);
    if (!d) return res.status(404).json({ error: 'Drive not found' });
    if (new Date(d.deadline) < new Date()) return res.status(400).json({ error: 'The deadline for this drive has passed.' });
    const [r] = await db.select().from(resumes).where(and(eq(resumes.id, String(req.body?.resumeId || '')), eq(resumes.userId, req.account.id)));
    if (!r) return res.status(404).json({ error: 'Choose one of your resumes to apply with.' });

    const { id, userId, shareSlug, isPublic, coverLetter, freeText, aiGeneratedContent, ...rest } = r;
    const snapshot = { ...rest, atsScore: serverAtsScore(r) };
    const matchScore = jdMatchScore(r, d.jd || '');
    const values = { driveId: d.id, userId: req.account.id, resumeId: r.id, resumeSnapshot: snapshot, matchScore, createdAt: new Date() };
    const [app] = await db
      .insert(applications)
      .values(values)
      .onConflictDoUpdate({ target: [applications.driveId, applications.userId], set: { resumeId: r.id, resumeSnapshot: snapshot, matchScore, createdAt: new Date() } })
      .returning({ driveId: applications.driveId, resumeId: applications.resumeId, matchScore: applications.matchScore, createdAt: applications.createdAt });
    res.status(201).json({ application: app });
  } catch (err) {
    console.error('Apply error:', err);
    res.status(500).json({ error: 'Could not submit your application' });
  }
});

const applicantRows = (driveId) => db
  .select({
    userId: applications.userId, fullName: users.fullName, email: users.email,
    matchScore: applications.matchScore, appliedAt: applications.createdAt, snapshot: applications.resumeSnapshot,
  })
  .from(applications)
  .innerJoin(users, eq(users.id, applications.userId))
  .where(eq(applications.driveId, driveId))
  .orderBy(desc(applications.matchScore));

// GET /drives/:id/applicants (TPO)
router.get('/drives/:id/applicants', tpo, async (req, res) => {
  try {
    const d = await myDrive(req);
    if (!d) return res.status(404).json({ error: 'Drive not found' });
    const rows = await applicantRows(d.id);
    res.json({
      drive: d,
      applicants: rows.map(({ snapshot, ...a }) => ({
        ...a, branch: branchOf(snapshot), atsScore: serverAtsScore(snapshot), completion: completion(snapshot),
      })),
    });
  } catch (err) {
    console.error('Applicants error:', err);
    res.status(500).json({ error: 'Could not load applicants' });
  }
});

// GET /drives/:id/zip (TPO) — every applicant's resume PDF + a summary CSV, as one ZIP
router.get('/drives/:id/zip', tpo, async (req, res) => {
  try {
    const d = await myDrive(req);
    if (!d) return res.status(404).json({ error: 'Drive not found' });
    const rows = await applicantRows(d.id);
    if (!rows.length) return res.status(400).json({ error: 'No applicants yet.' });

    const zip = new JSZip();
    const csv = [['Name', 'Email', 'Branch', 'JD match %', 'ATS score', 'Applied at', 'File'].map(csvCell).join(',')];
    const used = new Set();
    // One browser, one PDF at a time — keeps memory flat on small servers
    for (const a of rows) {
      let file = `${safeName(a.fullName)}.pdf`;
      for (let n = 2; used.has(file); n++) file = `${safeName(a.fullName)}_${n}.pdf`;
      used.add(file);
      // One broken resume must not block the whole drive's export
      try {
        const { pdf } = await renderPdf(generateResumeHTML(a.snapshot || {}));
        zip.file(file, pdf);
      } catch (err) {
        if (err.code === 'NO_BROWSER') throw err;
        console.error(`ZIP: could not render applicant ${a.userId}:`, err.message);
        file = 'could not render';
      }
      csv.push([a.fullName, a.email, branchOf(a.snapshot), a.matchScore ?? '', serverAtsScore(a.snapshot) ?? '', new Date(a.appliedAt).toISOString(), file].map(csvCell).join(','));
    }
    zip.file('applicants.csv', `﻿${csv.join('\r\n')}`);
    const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    res.set({
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${safeName(d.company)}_${safeName(d.role)}_applicants.zip"`,
      'Content-Length': buf.length,
    });
    res.send(buf);
  } catch (err) {
    if (err.code === 'NO_BROWSER') return res.status(503).json({ error: 'PDF rendering is unavailable on the server.' });
    console.error('ZIP error:', err);
    res.status(500).json({ error: 'Could not build the ZIP' });
  }
});

export { collegeKey };
export default router;
