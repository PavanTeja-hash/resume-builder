import { Router } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../db/index.js';
import { users, colleges } from '../db/schema.js';
import { eq, sql } from 'drizzle-orm';
import { authenticateToken, collegeKey } from '../middleware/auth.js';

const router = Router();

const signToken = (u) => jwt.sign({ id: u.id, email: u.email }, process.env.JWT_SECRET, { expiresIn: '7d' });

// Constant-time comparison so the invite code can't be guessed by timing
const sameSecret = (a, b) => {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// Public user shape + their college's branding
export async function publicUser(u) {
  let branding = null;
  const key = collegeKey(u.college);
  if (key) {
    const [c] = await db.select().from(colleges).where(eq(colleges.key, key));
    if (c) branding = { name: c.name, logo: c.logo || null, accentColor: c.accentColor || null };
  }
  return { id: u.id, email: u.email, fullName: u.fullName, role: u.role || 'student', college: u.college || '', branding };
}

// GET /api/auth/colleges — names already in use, for the signup autocomplete
router.get('/colleges', async (req, res) => {
  try {
    const rows = await db.execute(sql`
      SELECT min(trim(college)) AS name FROM users
      WHERE college IS NOT NULL AND trim(college) <> ''
      GROUP BY lower(trim(college)) ORDER BY 1 LIMIT 500`);
    res.json({ colleges: rows.rows.map((r) => r.name) });
  } catch (err) {
    console.error('Colleges error:', err);
    res.json({ colleges: [] });
  }
});

// POST /api/auth/signup  { fullName, email, password, college, role?: 'student'|'tpo', inviteCode? }
router.post('/signup', async (req, res) => {
  try {
    const { email, password, fullName } = req.body || {};
    const college = String(req.body?.college || '').trim().replace(/\s+/g, ' ').slice(0, 255);
    const role = req.body?.role === 'tpo' ? 'tpo' : 'student'; // 'admin' can never be self-assigned

    if (!email || !password || !fullName) {
      return res.status(400).json({ error: 'Email, password, and full name are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    if (role === 'tpo') {
      if (!process.env.TPO_INVITE_CODE) {
        return res.status(403).json({ error: 'Placement-cell sign-up is not enabled on this server yet.' });
      }
      if (!sameSecret(req.body?.inviteCode, process.env.TPO_INVITE_CODE)) {
        return res.status(403).json({ error: 'That invite code is not valid. Ask your administrator for the placement-cell code.' });
      }
      if (!college) return res.status(400).json({ error: 'Enter your college name.' });
    }

    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email.toLowerCase()));
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const [newUser] = await db
      .insert(users)
      .values({ email: email.toLowerCase(), password: hashedPassword, fullName, role, college: college || null })
      .returning();

    // First TPO of a college creates its branding row
    if (role === 'tpo') {
      await db.insert(colleges).values({ key: collegeKey(college), name: college, updatedBy: newUser.id }).onConflictDoNothing();
    }

    res.status(201).json({ message: 'Account created successfully', token: signToken(newUser), user: await publicUser(newUser) });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    res.json({ message: 'Login successful', token: signToken(user), user: await publicUser(user) });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
});

// GET /api/auth/me — current user with role, college and branding
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const [user] = await db.select().from(users).where(eq(users.id, req.user.id));
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user: await publicUser(user) });
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

// PUT /api/auth/me — students can set/change their college
router.put('/me', authenticateToken, async (req, res) => {
  try {
    const college = String(req.body?.college ?? '').trim().replace(/\s+/g, ' ').slice(0, 255);
    const [current] = await db.select().from(users).where(eq(users.id, req.user.id));
    if (!current) return res.status(404).json({ error: 'User not found' });
    if (current.role === 'tpo') return res.status(403).json({ error: 'Placement officers cannot change college here.' });
    const [user] = await db.update(users).set({ college: college || null, updatedAt: new Date() }).where(eq(users.id, req.user.id)).returning();
    res.json({ user: await publicUser(user) });
  } catch (err) {
    console.error('Update user error:', err);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

export default router;
