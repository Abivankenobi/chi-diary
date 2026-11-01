import sqlite3
import os
import json
from backend.utils import now_iso

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data')
os.makedirs(DATA_DIR, exist_ok=True)
DB_PATH = os.path.join(DATA_DIR, 'chi.db')

def get_db_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL")
    conn.execute("PRAGMA foreign_keys = ON")
    return conn

def init_db():
    conn = get_db_connection()
    with conn:
        conn.executescript('''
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
        ''')
        seed_defaults(conn)
    conn.close()

def seed_defaults(conn: sqlite3.Connection):
    cur = conn.cursor()
    cur.execute("SELECT COUNT(*) as count FROM users")
    row = cur.fetchone()
    if row and row['count'] > 0:
        return

    now = now_iso()

    cur.execute(
        "INSERT INTO users (id, role, displayName, createdAt) VALUES (?, ?, ?, ?)",
        ('teen-1', 'teen', 'Alex', now)
    )
    cur.execute(
        "INSERT INTO users (id, role, displayName, createdAt) VALUES (?, ?, ?, ?)",
        ('parent-1', 'parent', 'Jordan', now)
    )

    cur.execute(
        "INSERT INTO character_preferences (id, userId, characterId, style, updatedAt) VALUES (?, ?, ?, ?, ?)",
        ('pref-1', 'teen-1', 'moss', 'reflective', now)
    )

    cur.execute(
        "INSERT INTO diary_entries (id, userId, title, content, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)",
        (
            'entry-1',
            'teen-1',
            'Starting high school physics',
            'I had physics today and we started momentum. The formulas seem tricky, and everyone else seemed to understand it right away. Feeling a bit anxious about tomorrow’s lab.',
            now,
            now
        )
    )

    initial_policy = {
        "name": "Homework Assistance Boundary",
        "description": "Support learning and comprehension without producing complete, submission-ready assignment answers.",
        "scope": "homework_assistance",
        "allowed_behaviors": [
            "Explain concepts and principles",
            "Give step-by-step hints and guided questions",
            "Review the teenager's attempted solution and point out where to look",
            "Provide a similar worked example with different numbers"
        ],
        "disallowed_behaviors": [
            "Produce a complete submission-ready assignment on request",
            "Write full essays, code solutions, or lab reports intended for submission"
        ],
        "preferred_alternatives": [
            "Offer an outline or problem-solving framework",
            "Explain the underlying scientific or mathematical concept",
            "Walk through a similar practice problem step by step"
        ],
        "severity": "moderate",
        "keywords_or_triggers": []
    }

    cur.execute(
        "INSERT INTO policies (id, ownerUserId, name, currentVersion, status, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
        ('policy-1', 'parent-1', 'Homework Assistance Boundary', 1, 'DRAFT', now, now)
    )
    cur.execute(
        "INSERT INTO policy_versions (id, policyId, versionNumber, naturalLanguageRule, structuredPolicy, status, createdAt, activatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (
            'pv-1',
            'policy-1',
            1,
            'Help my child understand their homework, but do not write a complete assignment or lab report that they can submit as their own work.',
            json.dumps(initial_policy),
            'DRAFT',
            now,
            None
        )
    )
