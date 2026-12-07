import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import authRoutes from './routes/auth.js';
import resumeRoutes from './routes/resume.js';
import aiRoutes from './routes/ai.js';
import pdfRoutes from './routes/pdf.js';
import publicRoutes from './routes/public.js';
import placementRoutes from './routes/placement.js';
import { templateMeta, generateSampleHTML } from './templates/index.js';
import { logAIProviders } from './services/ai.js';
import { pool } from './db/index.js';

// Fail fast: without these the API cannot sign in anyone or reach the database
for (const key of ['JWT_SECRET', 'DATABASE_URL']) {
  if (!process.env[key]) {
    console.error(`Missing ${key}. Set it in backend/.env locally or in your host's environment settings.`);
    process.exit(1);
  }
}

const app = express();
const PORT = process.env.PORT || 5000;

// Behind Render/Vercel proxies: use the real client IP for rate limiting
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({ crossOriginResourcePolicy: false }));

// CORS: FRONTEND_URL may be a comma-separated list (e.g. production + preview URLs)
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);
app.use(cors({
  origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)),
  credentials: true,
  exposedHeaders: ['Content-Disposition', 'X-Resume-Scale', 'X-Resume-Overflow'],
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // 300 requests per window
  message: { error: 'Too many requests, please try again later.' },
  // Live preview re-renders on every edit and autosave runs often; don't count those
  skip: (req) => req.path === '/pdf/preview' || (req.method === 'PUT' && req.path.startsWith('/resumes/')),
});
app.use('/api/', limiter);

// Brute-force protection: failed logins per IP, and signups per IP (signup is
// also where the placement-cell invite code is checked, so it must not be guessable)
// (Generous per IP: a whole campus lab can share one public IP.)
app.use('/api/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  skipSuccessfulRequests: true, // only failed attempts count, so real users are not locked out
  message: { error: 'Too many failed sign-in attempts. Please wait 15 minutes and try again.' },
}));
// ...and per account, so an attacker rotating IPs still can't hammer one email
app.use('/api/auth/login', rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `email:${String(req.body?.email || '').trim().toLowerCase().slice(0, 255)}`,
  message: { error: 'Too many failed sign-in attempts for this account. Please try again in an hour.' },
}));
app.use('/api/auth/signup', rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true, // only failures (bad invite code, taken email) count
  message: { error: 'Too many failed sign-up attempts. Please try again later.' },
}));

// AI route gets stricter rate limiting
const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  message: { error: 'AI rate limit reached. Please wait a moment.' },
});
app.use('/api/ai/generate', aiLimiter);
// "Polish with AI" sits on every text field, so it gets its own, larger allowance
app.use('/api/ai/enhance', rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { error: 'Too many polish requests. Please wait a moment.' },
}));
app.use('/api/ai/project-description', aiLimiter);
app.use('/api/ai/suggest-skills', aiLimiter);
app.use('/api/ai/cover-letter', aiLimiter);
app.use('/api/ai/interview-prep', aiLimiter);
app.use('/api/ai/import', aiLimiter);
app.use(/^\/api\/resumes\/[^/]+\/tailor$/, aiLimiter);

// Static files
app.use(express.static('public'));

// Health check
app.get('/api/health', async (req, res) => {
  // Also checks the database, so the host's health check catches a bad DATABASE_URL
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'ok', timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'degraded', db: 'unreachable', timestamp: new Date().toISOString() });
  }
});

// Get template metadata (no auth needed)
app.get('/api/templates', (req, res) => {
  res.json({ templates: templateMeta });
});

// Full-size sample resume for a template, rendered with dummy data (no auth needed)
app.get('/api/templates/:id/sample', (req, res) => {
  if (!templateMeta.some((t) => t.id === req.params.id)) {
    return res.status(404).json({ error: 'Template not found' });
  }
  res.json({ html: generateSampleHTML(req.params.id) });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/resumes', resumeRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/pdf', pdfRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/placement', placementRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  // Body-parser errors (too large, bad JSON) carry their own status
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.type === 'entity.too.large' ? 'That upload is too large.' : 'Invalid request.' });
  }
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`\n🚀 Resume Builder API running on port ${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/api/health`);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
  logAIProviders();
  console.log('');
});

export default app;
