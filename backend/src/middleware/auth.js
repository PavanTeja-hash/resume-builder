import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';

export const collegeKey = (name) => String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Your session has expired. Please log in again.' });
  }
};

// Loads role + college from the database (not the token), so older tokens
// keep working and role changes take effect immediately. Use after authenticateToken.
export const loadAccount = async (req, res, next) => {
  try {
    const [u] = await db
      .select({ id: users.id, email: users.email, fullName: users.fullName, role: users.role, college: users.college })
      .from(users)
      .where(eq(users.id, req.user.id));
    if (!u) return res.status(401).json({ error: 'Account not found. Please log in again.' });
    req.account = { ...u, collegeKey: collegeKey(u.college) };
    next();
  } catch (err) {
    console.error('Load account error:', err);
    res.status(500).json({ error: 'Something went wrong' });
  }
};

// requireRole('tpo', 'admin') — must follow authenticateToken
export const requireRole = (...roles) => [
  loadAccount,
  (req, res, next) => {
    if (!roles.includes(req.account.role)) {
      return res.status(403).json({ error: 'You do not have access to this page.' });
    }
    if (req.account.role === 'tpo' && !req.account.collegeKey) {
      return res.status(403).json({ error: 'Your account has no college set.' });
    }
    next();
  },
];
