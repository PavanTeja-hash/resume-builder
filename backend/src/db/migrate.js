import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

const migrate = async () => {
  const client = await pool.connect();
  try {
    console.log('Running migrations...');

    await client.query(`
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      );

      CREATE TABLE IF NOT EXISTS resumes (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL DEFAULT 'Untitled Resume',
        template_id VARCHAR(50) NOT NULL DEFAULT 'classic-latex',
        is_complete BOOLEAN DEFAULT FALSE,
        personal_info JSONB DEFAULT '{}',
        education JSONB DEFAULT '[]',
        experience JSONB DEFAULT '[]',
        projects JSONB DEFAULT '[]',
        selected_role VARCHAR(255),
        skills JSONB DEFAULT '[]',
        certifications JSONB DEFAULT '[]',
        achievements JSONB DEFAULT '[]',
        languages JSONB DEFAULT '[]',
        hobbies TEXT,
        free_text TEXT,
        ai_generated_content JSONB DEFAULT '{}',
        summary TEXT,
        section_order JSONB DEFAULT '["personalInfo","summary","education","experience","projects","skills","certifications","achievements","languages","hobbies"]',
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_resumes_user_id ON resumes(user_id);
    `);

    // v2 — sharing, ATS score, cover letters.
    // Additive and idempotent: every new column is nullable or has a default.
    // (Older databases may still hold unused placement-era tables/columns —
    // colleges, drives, applications, users.role, users.college. They are
    // harmless and left in place; nothing here drops data.)
    await client.query(`
      ALTER TABLE resumes ADD COLUMN IF NOT EXISTS share_slug VARCHAR(32);
      ALTER TABLE resumes ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE resumes ADD COLUMN IF NOT EXISTS ats_score INTEGER;
      ALTER TABLE resumes ADD COLUMN IF NOT EXISTS cover_letter TEXT;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_resumes_share_slug ON resumes(share_slug) WHERE share_slug IS NOT NULL;
    `);

    console.log('Migrations completed successfully!');
  } catch (err) {
    console.error('Migration failed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
};

migrate();
