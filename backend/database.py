import sqlite3
import os
import json
import hashlib
import secrets
from datetime import datetime
from backend.utils import now_iso

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data')
os.makedirs(DATA_DIR, exist_ok=True)

def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    key = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt.encode('utf-8'), 100000)
    return f"{salt}:{key.hex()}"

def verify_password(password: str, hashed: str) -> bool:
    if not hashed or ':' not in hashed:
        return False
    try:
        salt, key_hex = hashed.split(':', 1)
        test_key = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt.encode('utf-8'), 100000)
        return secrets.compare_digest(test_key.hex(), key_hex)
    except Exception:
        return False

def get_db_path() -> str:
    return os.environ.get('CHI_DB_PATH') or os.path.join(DATA_DIR, 'chi.db')

def get_db_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(get_db_path())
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
                email TEXT UNIQUE,
                passwordHash TEXT,
                avatar TEXT DEFAULT '🌱',
                parentId TEXT REFERENCES users(id),
                familyCode TEXT,
                gradeLevel TEXT DEFAULT 'Grade 9',
                learningStyle TEXT DEFAULT 'Visual & Reflective',
                bio TEXT DEFAULT '',
                studyGoal TEXT DEFAULT 'Master high school fundamentals',
                createdAt TEXT NOT NULL,
                updatedAt TEXT DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                expiresAt TEXT NOT NULL,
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
                updatedAt TEXT DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS study_subjects (
                id TEXT PRIMARY KEY,
                userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                subjectNumber INTEGER NOT NULL,
                name TEXT NOT NULL,
                targetGoal TEXT NOT NULL,
                color TEXT NOT NULL DEFAULT 'emerald',
                createdAt TEXT NOT NULL,
                updatedAt TEXT DEFAULT ''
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
                updatedAt TEXT DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS conversations (
                id TEXT PRIMARY KEY,
                userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                characterId TEXT NOT NULL,
                createdAt TEXT NOT NULL,
                updatedAt TEXT DEFAULT ''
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
                updatedAt TEXT DEFAULT ''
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
        ''')

        # 1. Safe non-destructive column migrations for existing SQLite databases
        columns_to_add = [
            ("email", "TEXT"),
            ("passwordHash", "TEXT"),
            ("avatar", "TEXT DEFAULT '🌱'"),
            ("parentId", "TEXT REFERENCES users(id)"),
            ("familyCode", "TEXT"),
            ("gradeLevel", "TEXT DEFAULT 'Grade 9'"),
            ("learningStyle", "TEXT DEFAULT 'Visual & Reflective'"),
            ("bio", "TEXT DEFAULT ''"),
            ("studyGoal", "TEXT DEFAULT 'Master high school fundamentals'"),
            ("updatedAt", "TEXT")
        ]
        for col_name, col_def in columns_to_add:
            try:
                conn.execute(f"ALTER TABLE users ADD COLUMN {col_name} {col_def}")
            except Exception:
                pass  # Already exists

        # 2. Scalable High-Performance Indexes (created after columns are guaranteed to exist)
        try:
            conn.executescript('''
                CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
                CREATE INDEX IF NOT EXISTS idx_users_parentId ON users(parentId);
                CREATE INDEX IF NOT EXISTS idx_users_familyCode ON users(familyCode);
                CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(userId);
                CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
                CREATE INDEX IF NOT EXISTS idx_notebook_user ON notebook_entries(userId, subjectNumber);
                CREATE INDEX IF NOT EXISTS idx_subjects_user ON study_subjects(userId, subjectNumber);
                CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(userId);
                CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversationId, createdAt);
                CREATE INDEX IF NOT EXISTS idx_policies_owner ON policies(ownerUserId);
                CREATE INDEX IF NOT EXISTS idx_policy_versions_pol ON policy_versions(policyId);
                CREATE INDEX IF NOT EXISTS idx_validation_runs_ver ON validation_runs(policyVersionId);
                CREATE INDEX IF NOT EXISTS idx_study_events_user ON study_events(userId, createdAt);
                CREATE INDEX IF NOT EXISTS idx_decisions_conv ON policy_decisions(conversationId);
            ''')
        except Exception:
            pass

        seed_defaults(conn)
    conn.close()

def seed_defaults(conn: sqlite3.Connection):
    cur = conn.cursor()
    now = now_iso()
    default_pw_hash = hash_password('demo1234')

    # 1. Ensure default users exist first (prerequisite for foreign keys)
    cur.execute("SELECT id FROM users WHERE id = 'parent-1'")
    if not cur.fetchone():
        conn.execute(
            """INSERT INTO users (id, role, displayName, email, passwordHash, avatar, familyCode, createdAt, updatedAt)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            ('parent-1', 'parent', 'Jordan', 'jordan@learnquest.local', default_pw_hash, '🛡️', 'QUEST-742', now, now)
        )
    else:
        conn.execute(
            """UPDATE users SET 
                email = COALESCE(email, 'jordan@learnquest.local'),
                passwordHash = COALESCE(passwordHash, ?),
                familyCode = COALESCE(familyCode, 'QUEST-742'),
                avatar = COALESCE(avatar, '🛡️'),
                updatedAt = COALESCE(updatedAt, ?)
               WHERE id = 'parent-1'""",
            (default_pw_hash, now)
        )

    cur.execute("SELECT id FROM users WHERE id = 'teen-1'")
    if not cur.fetchone():
        conn.execute(
            """INSERT INTO users (id, role, displayName, email, passwordHash, avatar, parentId, familyCode, gradeLevel, learningStyle, studyGoal, createdAt, updatedAt)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            ('teen-1', 'teen', 'Alex', 'alex@learnquest.local', default_pw_hash, '🌱', 'parent-1', 'QUEST-742', 'Grade 9', 'Visual & Reflective', 'Master high school fundamentals', now, now)
        )
    else:
        conn.execute(
            """UPDATE users SET 
                email = COALESCE(email, 'alex@learnquest.local'),
                passwordHash = COALESCE(passwordHash, ?),
                parentId = COALESCE(parentId, 'parent-1'),
                familyCode = COALESCE(familyCode, 'QUEST-742'),
                avatar = COALESCE(avatar, '🌱'),
                gradeLevel = COALESCE(gradeLevel, 'Grade 9'),
                learningStyle = COALESCE(learningStyle, 'Visual & Reflective'),
                studyGoal = COALESCE(studyGoal, 'Master high school fundamentals'),
                updatedAt = COALESCE(updatedAt, ?)
               WHERE id = 'teen-1'""",
            (default_pw_hash, now)
        )

    # 2. Character preference for Alex
    cur.execute("SELECT id FROM character_preferences WHERE userId = 'teen-1'")
    if not cur.fetchone():
        conn.execute(
            "INSERT INTO character_preferences (id, userId, characterId, style, updatedAt) VALUES (?, ?, ?, ?, ?)",
            ('pref-1', 'teen-1', 'moss', 'reflective', now)
        )

    # 3. Ensure gamification & study schedule seeded for teen-1
    cur.execute("SELECT userId FROM gamification_profiles WHERE userId = 'teen-1'")
    if not cur.fetchone():
        today_date = datetime.now().strftime('%Y-%m-%d')
        conn.execute(
            "INSERT OR REPLACE INTO gamification_profiles (userId, score, stars, currentStreak, longestStreak, lastStudyDate, level, levelTitle, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            ('teen-1', 140, 8, 3, 4, today_date, 2, 'Focus Explorer', now)
        )

    cur.execute("SELECT id FROM study_schedules WHERE userId = 'teen-1'")
    if not cur.fetchone():
        conn.execute(
            """INSERT INTO study_schedules (
                id, userId, enabled, startHour, startMinute, endHour, endMinute,
                activeDays, studyGoalMinutes, bonusStarMultiplier, activeNowOverride, parentNote, updatedAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                'sched-1',
                'teen-1',
                1,
                16,
                0,
                19,
                0,
                json.dumps(['mon', 'tue', 'wed', 'thu', 'fri']),
                45,
                2,
                1, # activeNowOverride enabled for instant interactive demo
                'Parent Mandated Study Hours: 4:00 PM – 7:00 PM. 2x Stars and Streak Rewards active!',
                now
            )
        )

    # 4. Seed 6 subjects for teen-1
    cur.execute("SELECT COUNT(*) as count FROM study_subjects WHERE userId = 'teen-1'")
    subjs_count = cur.fetchone()['count']
    if subjs_count == 0:
        default_subjects = [
            ('subj-1', 'teen-1', 1, 'Mathematics', 'Practice algebraic equations, proofs, and geometry problem-solving', 'blue'),
            ('subj-2', 'teen-1', 2, 'Science & Physics', 'Master formulas (F=ma, p=mv), lab principles, and energy conservation', 'emerald'),
            ('subj-3', 'teen-1', 3, 'History & Social Studies', 'Understand causal timelines, primary sources, and democratic institutions', 'amber'),
            ('subj-4', 'teen-1', 4, 'English & Literature', 'Analyze themes, character arcs, thesis formulation, and essay drafting', 'purple'),
            ('subj-5', 'teen-1', 5, 'Biology & Life Sciences', 'Study cell structures, photosynthesis, genetics, and ecology systems', 'rose'),
            ('subj-6', 'teen-1', 6, 'Computer Science', 'Code algorithms, understand data structures, and debug clean logic', 'cyan')
        ]
        for s_id, u_id, num, s_name, goal, color in default_subjects:
            conn.execute(
                "INSERT INTO study_subjects (id, userId, subjectNumber, name, targetGoal, color, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (s_id, u_id, num, s_name, goal, color, now, now)
            )

    # 5. Seed initial running notebook entry if empty for teen-1
    cur.execute("SELECT COUNT(*) as count FROM notebook_entries WHERE userId = 'teen-1'")
    entries_count = cur.fetchone()['count']
    if entries_count == 0:
        initial_pointers = json.dumps([
            "Linear momentum formula: p = m * v (units: kg·m/s)",
            "Impulse theorem: J = F * Δt = Δp (change in momentum)",
            "Conservation principle: Total momentum before collision = total momentum after collision if no net external forces act",
            "Elastic vs Inelastic: Elastic collisions conserve both kinetic energy AND momentum; inelastic collisions conserve momentum only"
        ])
        conn.execute(
            """INSERT INTO notebook_entries (
                id, userId, subjectId, subjectNumber, subjectName, sessionTitle, keyPointers, sessionNotes, durationMinutes, duringStudyHours, starsEarned, createdAt, updatedAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                'note-1',
                'teen-1',
                'subj-2',
                2,
                'Science & Physics',
                'Momentum, Impulse & Conservation Laws',
                initial_pointers,
                'Worked through 4 practice problems on colliding lab carts. Remember that velocity is a vector so direction (+/- sign) matters when adding momentum vectors.',
                25,
                1,
                4,
                now,
                now
            )
        )

    # 6. Seed initial diary entry if empty
    cur.execute("SELECT COUNT(*) as count FROM diary_entries WHERE userId = 'teen-1'")
    if cur.fetchone()['count'] == 0:
        conn.execute(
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

    # 7. Seed initial policy if empty
    cur.execute("SELECT COUNT(*) as count FROM policies WHERE ownerUserId = 'parent-1'")
    if cur.fetchone()['count'] == 0:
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

        conn.execute(
            "INSERT INTO policies (id, ownerUserId, name, currentVersion, status, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
            ('policy-1', 'parent-1', 'Homework Assistance Boundary', 1, 'ACTIVE', now, now)
        )
        conn.execute(
            "INSERT INTO policy_versions (id, policyId, versionNumber, naturalLanguageRule, structuredPolicy, status, createdAt, activatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (
                'pv-1',
                'policy-1',
                1,
                'Help my child understand their homework, but do not write a complete assignment or lab report that they can submit as their own work.',
                json.dumps(initial_policy),
                'ACTIVE',
                now,
                now
            )
        )
