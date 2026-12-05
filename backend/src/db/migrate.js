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

    // v2 — roles, colleges, sharing, ATS score, cover letters, placement drives.
    // Additive and idempotent: every new column is nullable or has a default,
    // so older servers running against the same database keep working.
    await client.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'student';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS college VARCHAR(255);
      CREATE INDEX IF NOT EXISTS idx_users_college ON users (lower(trim(college)));

      ALTER TABLE resumes ADD COLUMN IF NOT EXISTS share_slug VARCHAR(32);
      ALTER TABLE resumes ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE resumes ADD COLUMN IF NOT EXISTS ats_score INTEGER;
      ALTER TABLE resumes ADD COLUMN IF NOT EXISTS cover_letter TEXT;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_resumes_share_slug ON resumes(share_slug) WHERE share_slug IS NOT NULL;

      CREATE TABLE IF NOT EXISTS colleges (
        key VARCHAR(255) PRIMARY KEY,           -- lower(trim(name))
        name VARCHAR(255) NOT NULL,
        logo TEXT,                              -- data: URL (png/jpeg/webp, small)
        accent_color VARCHAR(7),
        updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      );

      CREATE TABLE IF NOT EXISTS drives (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        college_key VARCHAR(255) NOT NULL,
        created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        company VARCHAR(255) NOT NULL,
        role VARCHAR(255) NOT NULL,
        jd TEXT,
        deadline TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_drives_college ON drives(college_key);

      CREATE TABLE IF NOT EXISTS applications (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        drive_id UUID NOT NULL REFERENCES drives(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        resume_id UUID REFERENCES resumes(id) ON DELETE SET NULL,
        resume_snapshot JSONB NOT NULL,         -- frozen copy sent to the TPO
        match_score INTEGER,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        UNIQUE (drive_id, user_id)
      );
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
