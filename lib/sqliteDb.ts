import { createRequire } from 'node:module';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

interface SqliteStatement {
  run(...params: unknown[]): unknown;
  get(...params: unknown[]): unknown;
  all(...params: unknown[]): unknown[];
}

interface SqliteDatabase {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatement;
}

const require = createRequire(import.meta.url);
// Use createRequire so Next.js/webpack does not try to bundle built-in node:sqlite
const { DatabaseSync } = require('node:sqlite') as {
  DatabaseSync: new (path: string) => SqliteDatabase;
};

const globalForSqlite = globalThis as unknown as {
  __sfLmsSqliteDb?: SqliteDatabase;
  __sfLmsSqliteInitialized?: boolean;
};

function getDbPath(): string {
  const configured = process.env.SQLITE_DB_PATH;
  if (configured) {
    return path.isAbsolute(configured) ? configured : path.join(process.cwd(), configured);
  }
  return path.join(process.cwd(), 'database', 'local.sqlite');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function initSchema(db: SqliteDatabase) {
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS institutions (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      website TEXT,
      logo_url TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      phone TEXT,
      user_metadata TEXT,
      created_at TEXT NOT NULL,
      last_seen_at TEXT
    );

    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE,
      institution_id TEXT,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      display_name TEXT,
      role TEXT NOT NULL DEFAULT 'student',
      timezone TEXT DEFAULT 'UTC',
      locale TEXT DEFAULT 'en',
      biography TEXT,
      avatar_url TEXT,
      skills TEXT,
      metadata TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES app_users(id) ON DELETE CASCADE,
      FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      institution_id TEXT,
      created_by TEXT NOT NULL,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      summary TEXT,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'draft',
      level TEXT NOT NULL DEFAULT 'beginner',
      cover_image_url TEXT,
      published_at TEXT,
      metadata TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE SET NULL,
      FOREIGN KEY (created_by) REFERENCES app_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS modules (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT,
      position INTEGER NOT NULL DEFAULT 0,
      metadata TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id TEXT PRIMARY KEY,
      module_id TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT,
      content TEXT,
      position INTEGER NOT NULL DEFAULT 0,
      duration_minutes INTEGER,
      published INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      progress REAL NOT NULL DEFAULT 0,
      enrolled_at TEXT NOT NULL,
      completed_at TEXT,
      metadata TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (user_id, course_id),
      FOREIGN KEY (user_id) REFERENCES app_users(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS progress_tracking (
      id TEXT PRIMARY KEY,
      enrollment_id TEXT NOT NULL,
      lesson_id TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      score REAL,
      metadata TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (enrollment_id, lesson_id),
      FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE,
      FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS assessments (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      title TEXT NOT NULL,
      assessment_type TEXT NOT NULL DEFAULT 'quiz',
      status TEXT NOT NULL DEFAULT 'draft',
      due_date TEXT,
      max_attempts INTEGER NOT NULL DEFAULT 1,
      passing_score REAL NOT NULL DEFAULT 70,
      published INTEGER NOT NULL DEFAULT 0,
      created_by TEXT NOT NULL,
      metadata TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      assessment_id TEXT,
      prompt TEXT NOT NULL,
      question_type TEXT NOT NULL,
      choices TEXT,
      correct_answer TEXT,
      points REAL NOT NULL DEFAULT 1,
      position INTEGER NOT NULL DEFAULT 0,
      metadata TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS attempts (
      id TEXT PRIMARY KEY,
      assessment_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      enrollment_id TEXT,
      status TEXT NOT NULL DEFAULT 'submitted',
      score REAL,
      metadata TEXT,
      started_at TEXT,
      submitted_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES app_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS answers (
      id TEXT PRIMARY KEY,
      attempt_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      response TEXT,
      score REAL,
      feedback TEXT,
      metadata TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (attempt_id) REFERENCES attempts(id) ON DELETE CASCADE,
      FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      course_id TEXT,
      lesson_id TEXT,
      event_type TEXT NOT NULL,
      payload TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lesson_comments (
      id TEXT PRIMARY KEY,
      lesson_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES app_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      course_id TEXT,
      author_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      target_role TEXT NOT NULL DEFAULT 'all',
      priority TEXT NOT NULL DEFAULT 'normal',
      pinned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
      FOREIGN KEY (author_id) REFERENCES app_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS learning_materials (
      id TEXT PRIMARY KEY,
      lesson_id TEXT NOT NULL,
      title TEXT NOT NULL,
      material_type TEXT NOT NULL DEFAULT 'document',
      source_url TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      actor_email TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      detail TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attendance_sessions (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      created_by TEXT NOT NULL,
      title TEXT NOT NULL,
      session_date TEXT NOT NULL,
      join_code TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES app_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS attendance_records (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'present',
      notes TEXT,
      checked_in_at TEXT NOT NULL,
      UNIQUE (session_id, user_id),
      FOREIGN KEY (session_id) REFERENCES attendance_sessions(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES app_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lesson_notes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      lesson_id TEXT NOT NULL,
      bookmarked INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      UNIQUE (user_id, lesson_id),
      FOREIGN KEY (user_id) REFERENCES app_users(id) ON DELETE CASCADE,
      FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS vr_worlds (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      environment TEXT NOT NULL DEFAULT 'cyber-neon',
      data_json TEXT NOT NULL,
      is_published INTEGER NOT NULL DEFAULT 0,
      submitted_for_grade INTEGER NOT NULL DEFAULT 0,
      grade_score REAL,
      instructor_remarks TEXT,
      graded_by TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES app_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS custom_3d_models (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Custom',
      parts_json TEXT NOT NULL,
      is_published INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES app_users(id) ON DELETE CASCADE
    );
  `);

  const announcementCols = db.prepare(`PRAGMA table_info(announcements)`).all() as Array<{ name: string }>;
  const colNames = new Set(announcementCols.map((col) => col.name));
  if (!colNames.has('priority')) {
    db.exec(`ALTER TABLE announcements ADD COLUMN priority TEXT NOT NULL DEFAULT 'normal';`);
  }
  if (!colNames.has('pinned')) {
    db.exec(`ALTER TABLE announcements ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;`);
  }
}

function seedDatabase(db: SqliteDatabase) {
  const existing = db.prepare('SELECT COUNT(*) AS cnt FROM app_users').get() as { cnt: number };
  if (existing.cnt > 0) return;

  const now = new Date().toISOString();
  const demoPasswordHash = hashPassword('Password123!');

  const instId = crypto.randomUUID();
  db.prepare(
    `INSERT INTO institutions (id, name, slug, website, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(instId, 'STEAM-CCW Academy', 'steam-ccw-academy', 'http://localhost:3000', now, now);

  const users = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      email: 'student@saintfrancis.edu',
      firstName: 'Alex',
      lastName: 'Rivera',
      role: 'student'
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      email: 'instructor@saintfrancis.edu',
      firstName: 'Mark',
      lastName: 'Silva',
      role: 'instructor'
    },
    {
      id: '33333333-3333-4333-8333-333333333333',
      email: 'admin@saintfrancis.edu',
      firstName: 'Elena',
      lastName: 'Cruz',
      role: 'administrator'
    }
  ];

  const insertUser = db.prepare(
    `INSERT INTO app_users (id, email, password_hash, user_metadata, created_at, last_seen_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  const insertProfile = db.prepare(
    `INSERT INTO profiles (id, user_id, institution_id, first_name, last_name, display_name, role, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const u of users) {
    const metadata = JSON.stringify({
      first_name: u.firstName,
      last_name: u.lastName,
      role: u.role
    });
    insertUser.run(u.id, u.email, demoPasswordHash, metadata, now, now);
    insertProfile.run(
      crypto.randomUUID(),
      u.id,
      instId,
      u.firstName,
      u.lastName,
      `${u.firstName} ${u.lastName}`,
      u.role,
      now,
      now
    );
  }

  // Seed sample course, module, lesson, enrollment, assessment, and questions
  const courseId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  db.prepare(
    `INSERT INTO courses (id, institution_id, created_by, title, slug, summary, description, status, level, published_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    courseId,
    instId,
    '22222222-2222-4222-8222-222222222222',
    'Introduction to STEAM Foundations',
    'intro-steam-foundations',
    'Core concepts across Science, Technology, Engineering, Arts, and Mathematics.',
    'A hands-on foundational course introducing interdisciplinary problem solving, scientific inquiry, and digital design.',
    'published',
    'beginner',
    now,
    now,
    now
  );

  const moduleId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  db.prepare(
    `INSERT INTO modules (id, course_id, title, summary, position, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    moduleId,
    courseId,
    'Module 1: Scientific Inquiry & Design Thinking',
    'Learn how hypotheses, prototypes, and iterative testing work together.',
    1,
    now,
    now
  );

  const lessonId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  db.prepare(
    `INSERT INTO lessons (id, module_id, title, summary, content, position, duration_minutes, published, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    lessonId,
    moduleId,
    '1.1 The Design Thinking Cycle',
    'Empathize, define, ideate, prototype, and test.',
    JSON.stringify({
      body: 'Design thinking pairs human-centered empathy with rapid prototyping and structured testing.'
    }),
    1,
    25,
    1,
    now,
    now
  );

  db.prepare(
    `INSERT INTO enrollments (id, user_id, course_id, status, progress, enrolled_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    crypto.randomUUID(),
    '11111111-1111-4111-8111-111111111111',
    courseId,
    'active',
    45,
    now,
    now,
    now
  );

  const assessmentId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  const dueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare(
    `INSERT INTO assessments (id, course_id, title, assessment_type, status, due_date, max_attempts, passing_score, published, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    assessmentId,
    courseId,
    'STEAM Foundations Check-in Quiz',
    'quiz',
    'published',
    dueDate,
    3,
    70,
    1,
    '22222222-2222-4222-8222-222222222222',
    now,
    now
  );

  db.prepare(
    `INSERT INTO questions (id, assessment_id, prompt, question_type, choices, correct_answer, points, position, metadata, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    crypto.randomUUID(),
    assessmentId,
    'Which step in Design Thinking focuses on building quick, testable models?',
    'multiple_choice',
    JSON.stringify(['Empathize', 'Define', 'Prototype', 'Archive']),
    JSON.stringify('Prototype'),
    10,
    1,
    JSON.stringify({ bank: 'STEAM Core' }),
    now,
    now
  );

  db.prepare(
    `INSERT INTO questions (id, assessment_id, prompt, question_type, choices, correct_answer, points, position, metadata, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    crypto.randomUUID(),
    assessmentId,
    'True or False: Iteration is an essential part of both engineering and scientific inquiry.',
    'boolean',
    JSON.stringify(['True', 'False']),
    JSON.stringify(true),
    10,
    2,
    JSON.stringify({ bank: 'STEAM Core' }),
    now,
    now
  );
}

export function getSqliteDb(): SqliteDatabase {
  if (!globalForSqlite.__sfLmsSqliteDb) {
    const dbPath = getDbPath();
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const db = new DatabaseSync(dbPath);
    globalForSqlite.__sfLmsSqliteDb = db;
  }

  if (!globalForSqlite.__sfLmsSqliteInitialized) {
    initSchema(globalForSqlite.__sfLmsSqliteDb);
    seedDatabase(globalForSqlite.__sfLmsSqliteDb);
    globalForSqlite.__sfLmsSqliteInitialized = true;
  }

  return globalForSqlite.__sfLmsSqliteDb;
}
