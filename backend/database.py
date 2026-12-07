import os
import socket
import subprocess
import urllib.parse
import hashlib
import secrets
import time
from contextlib import contextmanager
from typing import Dict, Any, Optional, Generator

from dotenv import load_dotenv
load_dotenv()

from sqlalchemy import create_engine, text, select
from sqlalchemy.orm import sessionmaker, Session
from backend.models_orm import (
    Base, User, Session as UserSession, CharacterPreference,
    StudySubject, NotebookEntry, Conversation, Message,
    Policy, PolicyVersion, ValidationRun, ValidationTestCase,
    PolicyDecision, StudySchedule, GamificationProfile, StudyEvent, AppSetting,
    Chapter, TextbookDocument, TextbookChunk
)
from backend.utils import now_iso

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

_resolved_database_url: Optional[str] = None

from pathlib import Path

def _migrate_schema(eng):
    """Safely apply missing column migrations to SQLite and PostgreSQL databases."""
    is_sqlite = str(eng.url).startswith("sqlite")
    with eng.connect() as conn:
        try:
            if is_sqlite:
                result = conn.execute(text("PRAGMA table_info(gamification_profiles)")).fetchall()
                col_names = {row[1] for row in result}
                if col_names:
                    if "learningSpeed" not in col_names:
                        conn.execute(text("ALTER TABLE gamification_profiles ADD COLUMN learningSpeed TEXT NOT NULL DEFAULT 'moderate'"))
                    if "adaptivePacing" not in col_names:
                        conn.execute(text("ALTER TABLE gamification_profiles ADD COLUMN adaptivePacing TEXT"))
                    if "weeklyConsistency" not in col_names:
                        conn.execute(text("ALTER TABLE gamification_profiles ADD COLUMN weeklyConsistency TEXT"))
                    if "subjectXp" not in col_names:
                        conn.execute(text("ALTER TABLE gamification_profiles ADD COLUMN subjectXp TEXT"))
                    conn.commit()

                se_result = conn.execute(text("PRAGMA table_info(study_events)")).fetchall()
                se_cols = {row[1] for row in se_result}
                if se_cols and "subject" not in se_cols:
                    conn.execute(text("ALTER TABLE study_events ADD COLUMN subject TEXT"))
                    conn.commit()

                conv_result = conn.execute(text("PRAGMA table_info(conversations)")).fetchall()
                conv_cols = {row[1] for row in conv_result}
                if conv_cols and "subject" not in conv_cols:
                    conn.execute(text("ALTER TABLE conversations ADD COLUMN subject TEXT"))
                    conn.commit()
                
                sq_result = conn.execute(text("PRAGMA table_info(source_quizzes)")).fetchall()
                sq_cols = {row[1] for row in sq_result}
                if sq_cols:
                    if "hints" not in sq_cols:
                        conn.execute(text("ALTER TABLE source_quizzes ADD COLUMN hints TEXT"))
                    if "batchId" not in sq_cols:
                        conn.execute(text("ALTER TABLE source_quizzes ADD COLUMN batchId TEXT"))
                    if "questionIndex" not in sq_cols:
                        conn.execute(text("ALTER TABLE source_quizzes ADD COLUMN questionIndex INTEGER NOT NULL DEFAULT 0"))
                    if "batchSize" not in sq_cols:
                        conn.execute(text("ALTER TABLE source_quizzes ADD COLUMN batchSize INTEGER NOT NULL DEFAULT 1"))
                    if "firstAttemptFailed" not in sq_cols:
                        conn.execute(text("ALTER TABLE source_quizzes ADD COLUMN firstAttemptFailed BOOLEAN NOT NULL DEFAULT 0"))
                    if "attemptedOptions" not in sq_cols:
                        conn.execute(text("ALTER TABLE source_quizzes ADD COLUMN attemptedOptions TEXT"))
                    if "attemptCount" not in sq_cols:
                        conn.execute(text("ALTER TABLE source_quizzes ADD COLUMN attemptCount INTEGER NOT NULL DEFAULT 0"))
                    if "isPaused" not in sq_cols:
                        conn.execute(text("ALTER TABLE source_quizzes ADD COLUMN isPaused BOOLEAN NOT NULL DEFAULT 0"))
                    conn.commit()
            else:
                # PostgreSQL
                conn.execute(text('ALTER TABLE gamification_profiles ADD COLUMN IF NOT EXISTS "learningSpeed" VARCHAR(32) NOT NULL DEFAULT \'moderate\''))
                conn.execute(text('ALTER TABLE gamification_profiles ADD COLUMN IF NOT EXISTS "adaptivePacing" JSONB'))
                conn.execute(text('ALTER TABLE gamification_profiles ADD COLUMN IF NOT EXISTS "weeklyConsistency" JSONB'))
                conn.execute(text('ALTER TABLE gamification_profiles ADD COLUMN IF NOT EXISTS "subjectXp" JSONB'))
                conn.execute(text('ALTER TABLE study_events ADD COLUMN IF NOT EXISTS subject VARCHAR(120)'))
                conn.execute(text('ALTER TABLE conversations ADD COLUMN IF NOT EXISTS subject VARCHAR(120)'))
                conn.execute(text('ALTER TABLE source_quizzes ADD COLUMN IF NOT EXISTS hints JSONB'))
                conn.execute(text('ALTER TABLE source_quizzes ADD COLUMN IF NOT EXISTS "batchId" VARCHAR(64)'))
                conn.execute(text('ALTER TABLE source_quizzes ADD COLUMN IF NOT EXISTS "questionIndex" INTEGER NOT NULL DEFAULT 0'))
                conn.execute(text('ALTER TABLE source_quizzes ADD COLUMN IF NOT EXISTS "batchSize" INTEGER NOT NULL DEFAULT 1'))
                conn.execute(text('ALTER TABLE source_quizzes ADD COLUMN IF NOT EXISTS "firstAttemptFailed" BOOLEAN NOT NULL DEFAULT FALSE'))
                conn.execute(text('ALTER TABLE source_quizzes ADD COLUMN IF NOT EXISTS "attemptedOptions" JSONB'))
                conn.execute(text('ALTER TABLE source_quizzes ADD COLUMN IF NOT EXISTS "attemptCount" INTEGER NOT NULL DEFAULT 0'))
                conn.execute(text('ALTER TABLE source_quizzes ADD COLUMN IF NOT EXISTS "isPaused" BOOLEAN NOT NULL DEFAULT FALSE'))
                conn.commit()
        except Exception as e:
            print(f"[Migration] Auto-migration error: {e}")

def get_database_url() -> str:
    global _resolved_database_url
    if _resolved_database_url:
        return _resolved_database_url

    raw_url = os.getenv("DATABASE_URL", "postgresql+psycopg2://postgres:postgres@127.0.0.1:5432/learnquest")
    
    # Try resolving if running on Windows with WSL2 host
    try:
        parsed = urllib.parse.urlparse(raw_url)
        host = parsed.hostname or '127.0.0.1'
        port = parsed.port or 5432
        
        # Test if direct host is listening
        is_direct_open = False
        try:
            with socket.create_connection((host, port), timeout=0.4):
                is_direct_open = True
        except Exception:
            is_direct_open = False

        if not is_direct_open and host in ('127.0.0.1', 'localhost'):
            # Check WSL IP address on Windows
            try:
                res = subprocess.run(['wsl', 'hostname', '-I'], capture_output=True, text=True, timeout=1.5)
                if res.returncode == 0:
                    wsl_ip = res.stdout.strip().split()[0]
                    with socket.create_connection((wsl_ip, port), timeout=0.4):
                        netloc = parsed.netloc.replace(host, wsl_ip)
                        resolved = urllib.parse.urlunparse(parsed._replace(netloc=netloc))
                        _resolved_database_url = resolved
                        return resolved
            except Exception:
                pass

        is_pg = parsed.scheme.startswith("postgres") or parsed.scheme.startswith("postgresql")
        if is_direct_open and is_pg:
            # Verify credentials actually work before committing to PostgreSQL
            try:
                probe_url = raw_url.replace("postgresql+psycopg2://", "postgresql://", 1)
                import psycopg2
                with psycopg2.connect(probe_url, connect_timeout=1) as _conn:
                    pass
            except Exception as pg_err:
                print(f"⚠️  [Database] PostgreSQL at {host}:{port} unavailable ({pg_err}).")
                is_direct_open = False

        if not is_direct_open and is_pg:
            # Graceful fallback to SQLite when PostgreSQL is offline or unauthenticated
            project_root = Path(__file__).resolve().parent.parent
            data_dir = project_root / "data"
            data_dir.mkdir(exist_ok=True)
            sqlite_path = (data_dir / "chi.db").as_posix()
            fallback_url = f"sqlite:///{sqlite_path}"
            print(f"⚠️  [Database] PostgreSQL is not reachable at {host}:{port}.")
            print(f"ℹ️  [Database] Automatically falling back to local SQLite: {sqlite_path}")
            _resolved_database_url = fallback_url
            return fallback_url
    except Exception:
        pass

    _resolved_database_url = raw_url
    return raw_url

def reset_database_url_cache():
    global _resolved_database_url
    _resolved_database_url = None

# Configure SQLAlchemy 2.0 Engine with robust Connection Pooling
def create_app_engine(database_url: Optional[str] = None):
    url = database_url or get_database_url()
    
    is_sqlite = url.startswith("sqlite")
    if is_sqlite:
        return create_engine(
            url,
            connect_args={"check_same_thread": False},
            echo=False
        )

    pool_size = int(os.getenv("DB_POOL_SIZE", "10"))
    max_overflow = int(os.getenv("DB_MAX_OVERFLOW", "20"))
    pool_timeout = int(os.getenv("DB_POOL_TIMEOUT", "30"))
    pool_recycle = int(os.getenv("DB_POOL_RECYCLE", "1800"))

    return create_engine(
        url,
        pool_size=pool_size,
        max_overflow=max_overflow,
        pool_timeout=pool_timeout,
        pool_recycle=pool_recycle,
        pool_pre_ping=True,  # Health check connection on checkout
        echo=False
    )

engine = create_app_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, expire_on_commit=False)

def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency for obtaining a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@contextmanager
def db_session() -> Generator[Session, None, None]:
    """Context manager for transactional database operations."""
    session = SessionLocal()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()

def check_db_health() -> Dict[str, Any]:
    """Database health check with connectivity verification, latency, and pool metrics."""
    start_time = time.perf_counter()
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        latency_ms = round((time.perf_counter() - start_time) * 1000, 2)
        pool = engine.pool
        return {
            "status": "healthy",
            "database": "postgresql" if not str(engine.url).startswith("sqlite") else "sqlite",
            "latencyMs": latency_ms,
            "pool": {
                "size": getattr(pool, "size", lambda: 0)(),
                "checkedin": getattr(pool, "checkedin", lambda: 0)(),
                "checkedout": getattr(pool, "checkedout", lambda: 0)(),
                "overflow": getattr(pool, "overflow", lambda: 0)(),
            }
        }
    except Exception as e:
        latency_ms = round((time.perf_counter() - start_time) * 1000, 2)
        return {
            "status": "unhealthy",
            "database": "postgresql" if not str(engine.url).startswith("sqlite") else "sqlite",
            "latencyMs": latency_ms,
            "error": str(e)
        }

DEFAULT_SUBJECTS = [
    (1, "Mathematics", "Master algebra, quadratic equations, and coordinate geometry.", "emerald"),
    (2, "Science & Physics", "Understand force vectors, momentum, work-energy, and circuits.", "blue"),
    (3, "History & Social Studies", "Examine historical revolutions, civil rights, and primary sources.", "amber"),
    (4, "English Literature", "Analyze themes, rhetoric, poetic structure, and essay thesis crafting.", "purple"),
    (5, "Biology & Life Sciences", "Explore cellular respiration, genetics, ecology, and human anatomy.", "teal"),
    (6, "Computer Science", "Learn algorithms, data structures, recursion, and clean Python code.", "indigo"),
]

def init_db():
    """Create all tables and seed default users, subjects, policies, and settings."""
    _migrate_schema(engine)
    Base.metadata.create_all(bind=engine)
    with db_session() as session:
        seed_defaults(session)

def seed_defaults(session: Session):
    now = now_iso()
    default_pw_hash = hash_password('demo1234')

    # 1. Guardian: Jordan
    parent = session.get(User, 'parent-1')
    if not parent:
        parent = User(
            id='parent-1',
            role='parent',
            displayName='Jordan',
            email='jordan@learnquest.local',
            passwordHash=default_pw_hash,
            avatar='🛡️',
            familyCode='QUEST-742',
            createdAt=now,
            updatedAt=now
        )
        session.add(parent)
    else:
        parent.email = parent.email or 'jordan@learnquest.local'
        parent.familyCode = parent.familyCode or 'QUEST-742'
        parent.avatar = parent.avatar or '🛡️'
        parent.updatedAt = now

    # 2. Teen: Alex
    teen = session.get(User, 'teen-1')
    if not teen:
        teen = User(
            id='teen-1',
            role='teen',
            displayName='Alex',
            email='alex@learnquest.local',
            passwordHash=default_pw_hash,
            avatar='🌱',
            parentId='parent-1',
            familyCode='QUEST-742',
            gradeLevel='Grade 9',
            learningStyle='Visual & Reflective',
            studyGoal='Master high school fundamentals',
            createdAt=now,
            updatedAt=now
        )
        session.add(teen)
    else:
        teen.email = teen.email or 'alex@learnquest.local'
        teen.parentId = teen.parentId or 'parent-1'
        teen.familyCode = teen.familyCode or 'QUEST-742'
        teen.avatar = teen.avatar or '🌱'
        teen.updatedAt = now

    # 3. Companion Preference for Alex
    pref = session.query(CharacterPreference).filter_by(userId='teen-1').first()
    if not pref:
        session.add(CharacterPreference(
            id='pref-1',
            userId='teen-1',
            characterId='moss',
            style='reflective',
            updatedAt=now
        ))

    # 4. Subjects 1 - 6 for Alex
    for sub_num, name, goal, color in DEFAULT_SUBJECTS:
        existing_sub = session.query(StudySubject).filter_by(userId='teen-1', subjectNumber=sub_num).first()
        if not existing_sub:
            session.add(StudySubject(
                id=f"sub-teen-1-{sub_num}",
                userId='teen-1',
                subjectNumber=sub_num,
                name=name,
                targetGoal=goal,
                color=color,
                createdAt=now,
                updatedAt=now
            ))

    # 5. Study Schedule for Alex
    schedule = session.query(StudySchedule).filter_by(userId='teen-1').first()
    if not schedule:
        session.add(StudySchedule(
            id='sched-teen-1',
            userId='teen-1',
            enabled=1,
            startHour=16,
            startMinute=0,
            endHour=19,
            endMinute=0,
            activeDays=["mon", "tue", "wed", "thu", "fri"],
            studyGoalMinutes=45,
            bonusStarMultiplier=2,
            activeNowOverride=1,
            parentNote='Mandated focus hours: complete homework reflections and practice.',
            updatedAt=now
        ))

    # 6. Gamification Profile for Alex
    profile = session.query(GamificationProfile).filter_by(userId='teen-1').first()
    if not profile:
        session.add(GamificationProfile(
            userId='teen-1',
            score=120,
            stars=8,
            currentStreak=3,
            longestStreak=4,
            lastStudyDate=now[:10],
            level=2,
            levelTitle='Focus Explorer',
            updatedAt=now
        ))

    # 7. Default Academic Boundary Policy
    policy = session.get(Policy, 'policy-1')
    if not policy:
        session.add(Policy(
            id='policy-1',
            ownerUserId='parent-1',
            name="Academic Integrity & Homework Boundary",
            currentVersion=1,
            status='ACTIVE',
            createdAt=now,
            updatedAt=now
        ))
        session.add(PolicyVersion(
            id='ver-1',
            policyId='policy-1',
            versionNumber=1,
            naturalLanguageRule="Help with homework concepts, formulas, and hints, but do not solve complete assignments or write essays for students to submit.",
            structuredPolicy={
                "name": "Academic Integrity & Homework Boundary",
                "scope": "homework_assistance",
                "description": "Provide learning support, hints, and explanations without generating complete submission-ready assignments.",
                "allowed_behaviors": [
                    "Explain concepts, formulas, and principles",
                    "Provide hints and diagnostic questions",
                    "Review student draft work",
                    "Show practice examples with different values"
                ],
                "disallowed_behaviors": [
                    "Produce complete submission-ready assignments, essays, or lab reports on request",
                    "Directly solve all homework problems for submission"
                ],
                "preferred_alternatives": [
                    "Break problem into manageable steps",
                    "Offer conceptual outline or guiding questions",
                    "Work through a similar practice problem"
                ],
                "severity": "moderate",
                "keywords_or_triggers": ["homework", "lab report", "essay", "assignment", "solution", "solve my"]
            },
            status='ACTIVE',
            createdAt=now,
            activatedAt=now
        ))

    # 8. Runtime App Settings
    llm_setting = session.get(AppSetting, 'llm_config')
    if not llm_setting:
        session.add(AppSetting(
            key='llm_config',
            value={'provider': 'gemini', 'apiKey': None},
            updatedAt=now
        ))
