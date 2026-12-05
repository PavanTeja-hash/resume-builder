import { pgTable, uuid, varchar, text, timestamp, jsonb, boolean, integer } from 'drizzle-orm/pg-core';

// Users table
export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  password: varchar('password', { length: 255 }).notNull(),
  fullName: varchar('full_name', { length: 255 }).notNull(),
  role: varchar('role', { length: 20 }).notNull().default('student'), // student | tpo | admin
  college: varchar('college', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Resumes table
export const resumes = pgTable('resumes', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  title: varchar('title', { length: 255 }).notNull().default('Untitled Resume'),
  templateId: varchar('template_id', { length: 50 }).notNull().default('classic-latex'),
  isComplete: boolean('is_complete').default(false),

  // Personal Info
  personalInfo: jsonb('personal_info').default({}).$type(),
  // { fullName, email, phone, linkedin, github, portfolio, location }

  // Education - array of entries
  education: jsonb('education').default([]).$type(),
  // [{ institution, degree, branch, score, scoreType, startDate, endDate, current }]

  // Experience / Internships - array
  experience: jsonb('experience').default([]).$type(),
  // [{ company, role, location, startDate, endDate, current, description, bullets }]

  // Projects - array
  projects: jsonb('projects').default([]).$type(),
  // [{ title, techStack, description, bullets, link, github }]

  // Skills
  selectedRole: varchar('selected_role', { length: 255 }),
  skills: jsonb('skills').default([]).$type(),
  // [{ category, items: string[] }]

  // Certifications - array
  certifications: jsonb('certifications').default([]).$type(),
  // [{ name, issuer, date, link }]

  // Achievements - array
  achievements: jsonb('achievements').default([]).$type(),
  // [{ title, description, date }]

  // Languages
  languages: jsonb('languages').default([]).$type(),
  // [{ language, proficiency }]

  // Hobbies
  hobbies: text('hobbies'),

  // Free text AI input
  freeText: text('free_text'),

  // AI-generated content (processed version)
  aiGeneratedContent: jsonb('ai_generated_content').default({}).$type(),

  // Summary / Objective (AI can generate this)
  summary: text('summary'),

  // Section order (for drag reordering)
  sectionOrder: jsonb('section_order').default([
    'personalInfo', 'summary', 'education', 'experience',
    'projects', 'skills', 'certifications', 'achievements',
    'languages', 'hobbies'
  ]).$type(),

  // Public share link (/r/:slug), cached ATS score, saved cover letter
  shareSlug: varchar('share_slug', { length: 32 }),
  isPublic: boolean('is_public').notNull().default(false),
  atsScore: integer('ats_score'),
  coverLetter: text('cover_letter'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// College branding, keyed by lower(trim(college name))
export const colleges = pgTable('colleges', {
  key: varchar('key', { length: 255 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  logo: text('logo'),
  accentColor: varchar('accent_color', { length: 7 }),
  updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Placement drives created by a TPO for their college
export const drives = pgTable('drives', {
  id: uuid('id').defaultRandom().primaryKey(),
  collegeKey: varchar('college_key', { length: 255 }).notNull(),
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  company: varchar('company', { length: 255 }).notNull(),
  role: varchar('role', { length: 255 }).notNull(),
  jd: text('jd'),
  deadline: timestamp('deadline').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// A student's application to a drive, with a frozen copy of the resume sent
export const applications = pgTable('applications', {
  id: uuid('id').defaultRandom().primaryKey(),
  driveId: uuid('drive_id').references(() => drives.id, { onDelete: 'cascade' }).notNull(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  resumeId: uuid('resume_id').references(() => resumes.id, { onDelete: 'set null' }),
  resumeSnapshot: jsonb('resume_snapshot').notNull(),
  matchScore: integer('match_score'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
