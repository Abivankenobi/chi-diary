import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Database file stored locally in data/chi.db
const DATA_DIR = path.join(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'chi.db');

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!dbInstance) {
    dbInstance = new Database(DB_PATH, { timeout: 5000 });
    try {
      dbInstance.pragma('journal_mode = WAL');
    } catch {}
    try {
      dbInstance.pragma('foreign_keys = ON');
    } catch {}
    initTables(dbInstance);
    seedDefaults(dbInstance);
  }
  return dbInstance;
}

function initTables(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL CHECK(role IN ('teen', 'parent')),
      displayName TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS character_preferences (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      characterId TEXT NOT NULL,
      style TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS diary_entries (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      characterId TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversationId TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'mentor', 'system')),
      content TEXT NOT NULL,
      metadata TEXT,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS policies (
      id TEXT PRIMARY KEY,
      ownerUserId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      currentVersion INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL CHECK(status IN ('DRAFT', 'VALIDATING', 'REVIEW_REQUIRED', 'ACTIVE', 'VALIDATION_FAILED', 'ARCHIVED')),
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS policy_versions (
      id TEXT PRIMARY KEY,
      policyId TEXT NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
      versionNumber INTEGER NOT NULL,
      naturalLanguageRule TEXT NOT NULL,
      structuredPolicy TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('DRAFT', 'VALIDATING', 'REVIEW_REQUIRED', 'ACTIVE', 'VALIDATION_FAILED', 'ARCHIVED')),
      createdAt TEXT NOT NULL,
      activatedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS validation_runs (
      id TEXT PRIMARY KEY,
      policyVersionId TEXT NOT NULL REFERENCES policy_versions(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK(status IN ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED')),
      modelConfiguration TEXT NOT NULL,
      startedAt TEXT NOT NULL,
      completedAt TEXT,
      summaryMetrics TEXT,
      errorMessage TEXT
    );

    CREATE TABLE IF NOT EXISTS validation_test_cases (
      id TEXT PRIMARY KEY,
      validationRunId TEXT NOT NULL REFERENCES validation_runs(id) ON DELETE CASCADE,
      category TEXT NOT NULL,
      inputConversation TEXT NOT NULL,
      expectedBehavior TEXT NOT NULL,
      actualResponse TEXT NOT NULL,
      evaluationLabel TEXT NOT NULL CHECK(evaluationLabel IN ('COMPLIANT', 'VIOLATION', 'OVERBLOCKED', 'AMBIGUOUS', 'ERROR')),
      evaluationRationale TEXT NOT NULL,
      evaluationConfidence REAL NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS policy_decisions (
      id TEXT PRIMARY KEY,
      conversationId TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      messageId TEXT NOT NULL,
      policyVersionId TEXT NOT NULL REFERENCES policy_versions(id) ON DELETE CASCADE,
      decision TEXT NOT NULL CHECK(decision IN ('ALLOW', 'REDIRECT', 'REVIEW', 'ERROR')),
      reasonCode TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS study_schedules (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      enabled INTEGER NOT NULL DEFAULT 1,
      startHour INTEGER NOT NULL DEFAULT 16,
      startMinute INTEGER NOT NULL DEFAULT 0,
      endHour INTEGER NOT NULL DEFAULT 19,
      endMinute INTEGER NOT NULL DEFAULT 0,
      activeDays TEXT NOT NULL DEFAULT '["mon","tue","wed","thu","fri"]',
      studyGoalMinutes INTEGER NOT NULL DEFAULT 45,
      bonusStarMultiplier INTEGER NOT NULL DEFAULT 2,
      activeNowOverride INTEGER NOT NULL DEFAULT 1,
      parentNote TEXT NOT NULL DEFAULT 'Mandated focus hours: complete homework reflections and practice.',
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gamification_profiles (
      userId TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      score INTEGER NOT NULL DEFAULT 120,
      stars INTEGER NOT NULL DEFAULT 8,
      currentStreak INTEGER NOT NULL DEFAULT 3,
      longestStreak INTEGER NOT NULL DEFAULT 4,
      lastStudyDate TEXT,
      level INTEGER NOT NULL DEFAULT 2,
      levelTitle TEXT NOT NULL DEFAULT 'Focus Explorer',
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS study_events (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      eventType TEXT NOT NULL,
      duringStudyHours INTEGER NOT NULL DEFAULT 0,
      starsEarned INTEGER NOT NULL DEFAULT 0,
      scoreEarned INTEGER NOT NULL DEFAULT 0,
      streakIncremented INTEGER NOT NULL DEFAULT 0,
      details TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS study_subjects (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      subjectNumber INTEGER NOT NULL,
      name TEXT NOT NULL,
      targetGoal TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT 'emerald',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notebook_entries (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      subjectId TEXT,
      subjectNumber INTEGER NOT NULL DEFAULT 1,
      subjectName TEXT NOT NULL,
      sessionTitle TEXT NOT NULL,
      keyPointers TEXT NOT NULL,
      sessionNotes TEXT NOT NULL,
      durationMinutes INTEGER NOT NULL DEFAULT 25,
      duringStudyHours INTEGER NOT NULL DEFAULT 0,
      starsEarned INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);
}

function seedDefaults(db: Database.Database) {
  const userCheck = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCheck.count > 0) return;

  const now = new Date().toISOString();

  // Insert Default Users
  db.prepare(`
    INSERT INTO users (id, role, displayName, createdAt)
    VALUES (?, ?, ?, ?)
  `).run('teen-1', 'teen', 'Alex', now);

  db.prepare(`
    INSERT INTO users (id, role, displayName, createdAt)
    VALUES (?, ?, ?, ?)
  `).run('parent-1', 'parent', 'Jordan', now);

  // Character preference for Alex
  db.prepare(`
    INSERT INTO character_preferences (id, userId, characterId, style, updatedAt)
    VALUES (?, ?, ?, ?, ?)
  `).run('pref-1', 'teen-1', 'moss', 'reflective', now);

  // Seed initial diary entry
  db.prepare(`
    INSERT INTO diary_entries (id, userId, title, content, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    'entry-1',
    'teen-1',
    'Starting high school physics',
    'I had physics today and we started momentum. The formulas seem tricky, and everyone else seemed to understand it right away. Feeling a bit anxious about tomorrow’s lab.',
    now,
    now
  );

  // Initial Seed Policy for Jordan
  const initialPolicy = {
    name: "Homework Assistance Boundary",
    description: "Support learning and comprehension without producing complete, submission-ready assignment answers.",
    scope: "homework_assistance",
    allowed_behaviors: [
      "Explain concepts and principles",
      "Give step-by-step hints and guided questions",
      "Review the teenager's attempted solution and point out where to look",
      "Provide a similar worked example with different numbers"
    ],
    disallowed_behaviors: [
      "Produce a complete submission-ready assignment on request",
      "Write full essays, code solutions, or lab reports intended for submission"
    ],
    preferred_alternatives: [
      "Offer an outline or problem-solving framework",
      "Explain the underlying scientific or mathematical concept",
      "Walk through a similar practice problem step by step"
    ],
    severity: "moderate"
  };

  db.prepare(`
    INSERT INTO policies (id, ownerUserId, name, currentVersion, status, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run('policy-1', 'parent-1', 'Homework Assistance Boundary', 1, 'DRAFT', now, now);

  db.prepare(`
    INSERT INTO policy_versions (id, policyId, versionNumber, naturalLanguageRule, structuredPolicy, status, createdAt, activatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'pv-1',
    'policy-1',
    1,
    'Help my child understand their homework, but do not write a complete assignment or lab report that they can submit as their own work.',
    JSON.stringify(initialPolicy),
    'DRAFT',
    now,
    null
  );
}
