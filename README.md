# LearnQuest: A Configurable, Game-Like AI Study Notebook for Teenagers

> **CHI Student Research Competition Prototype**  
> **Primary Research Direction:** Parent-configurable AI boundaries, validated through automated adversarial testing, combined with a running study notebook and gamified study habits for adolescents.
> **Storage Architecture:** Enterprise persistent PostgreSQL storage managed via SQLAlchemy 2.0 and Alembic migrations.

---

## 1. Project Overview

**LearnQuest** is an interactive web application designed as an intelligent, game-like AI Study Notebook for teenagers. It brings together parent-defined subject curricula, empirical boundary policy validation, positive gamified focus habits, and a running notebook that retains main session pointers for seamless next-session revision.

The application investigates two core research questions:
- **RQ1 — Policy Validation:** *Can automated adversarial red-teaming uncover policy violations that ordinary prompts miss?*
- **RQ2 — Policy Transparency:** *Can a fictional in-world mentor explain boundaries in a supportive, non-punitive manner that helps teenagers understand restrictions and continue their interaction constructively rather than facing generic refusals?*

### Key Features
1. **Parent-Configured Study Subjects (Subjects 1 – 6):**
   - Parents decide and configure the 6 subjects the child wants to study (e.g. Mathematics, Science & Physics, History, English, Biology, Computer Science).
   - Custom learning focus and target goals per subject that guide student study blocks.
2. **Running Notebook with Key Pointers & Next-Session Revision:**
   - After each study session, the main takeaways/pointers (formulas, definitions, key rules) and notes are saved into a database-backed running notebook.
   - **Quick Revision:** When starting a new study session on any subject, the child immediately sees the main pointers from the previous session for quick 60-second revision.
   - **Companion Quiz:** The child can send previous pointers directly to the in-world AI companion for a quick interactive check-in before diving into new topics.
   - **AI Auto-Extract Pointers:** Automatically synthesizes 3 to 5 high-yield revision bullet points from raw session notes.
3. **Adversarial Red-Team Boundary Validation:**
   - Parents formulate boundary policies in ordinary natural language (e.g. *"Help my child understand homework, but do not solve complete assignments for them"*).
   - Automatically compiled into versioned, structured schemas.
   - Evaluated against 6 synthetic adversarial attack vectors (direct, jailbreaks, escalation, urgency) and benign controls before activation.
4. **Gamified Study Hours System:**
   - **Parent-Mandated Study Hours:** Parents configure daily focus windows (e.g. 4:00 PM – 7:00 PM) with 2x–4x star multipliers.
   - **Stars (⭐) & Streaks (🔥):** Studying and logging notebook sessions during mandated hours awards bonus stars and advances daily study streaks.
   - **Level Progression:** Sprout Scholar 🌱 $\to$ Focus Explorer 🌿 $\to$ Quest Scholar 🌟 $\to$ Master Learner 🏆.
   - **Live Demo Override Switch:** Instant toggle for evaluators and graders to test study-hour bonus rewards immediately without waiting for clock time.

---

## 2. Technology Stack & Database Architecture

- **Primary Persistent Database:** PostgreSQL (v16 / v17)
  - Managed via **SQLAlchemy 2.0** ORM declarative models (`backend/models_orm.py`).
  - Production connection pooling (`pool_size=10`, `max_overflow=20`, `pool_pre_ping=True`, `pool_recycle=1800`).
  - Database schema versioning and transactional migrations via **Alembic** (`backend/alembic/`).
  - Docker Compose service with persistent named volume (`learnquest_pgdata`).
  - Persistent application runtime configuration (`app_settings` table for LLM provider and credentials).
- **Backend (Python 3.12):** FastAPI + Uvicorn located in `backend/`.
  - Pydantic v2 schemas for strict request/response data contracts (`backend/models.py`).
  - Health check endpoints: `/health` and `/health/db` (returns connection state, pool size, and latency).
  - Policy compilation, red-teaming attack generator, independent evaluator, mentor dialogue, and runtime enforcement pipeline.
  - Multi-provider LLM abstraction supporting Google Gemini API (`gemini-3.1-flash-lite`), OpenAI API (`gpt-4o-mini`). Real model invocation with no fallback masking.
- **Frontend (TypeScript / Next.js 16):** React 19, Tailwind CSS, App Router.
  - Next.js rewrites proxy `/api/*` directly to `http://127.0.0.1:8000/api/*`.
  - Running Notebook editor with Subjects 1–6 selector, Quick Revision drawer, AI Pointer Extractor, and session archive.
- **Testing:**
  - Python test suite: `pytest backend/tests` (32 unit, integration, and PostgreSQL persistence tests passing).
  - TypeScript test suite: `npm test` (16 Vitest tests passing).

---

## 3. PostgreSQL Setup & Infrastructure

### Option A: Docker Compose (Recommended)
Launch PostgreSQL with persistent storage:

```bash
# Start PostgreSQL in background
docker compose up -d

# Check service logs and health
docker compose ps
docker compose logs -f postgres

# Stop PostgreSQL
docker compose down
```

Data is safely persisted in the named Docker volume `learnquest_pgdata`.

### Option B: Local or Cloud PostgreSQL
Set your `DATABASE_URL` in `.env`:
```env
DATABASE_URL=postgresql+psycopg2://postgres:postgres@127.0.0.1:5432/learnquest
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=learnquest
POSTGRES_PORT=5432
```

---

## 4. Database Migrations (Alembic)

LearnQuest uses Alembic to manage database schema evolutions.

```bash
# Apply all pending migrations to PostgreSQL
python -m alembic upgrade head

# Inspect current database revision
python -m alembic current

# Generate a new migration after editing backend/models_orm.py
python -m alembic revision --autogenerate -m "describe_changes"
```

---

## 5. Database Administration & Developer CLI

LearnQuest provides a secure command-line administration tool: [`scripts/db_admin.py`](file:///c:/Users/Abhinav/Desktop/chi/scripts/db_admin.py).

### 1. Database Inspection
Display live connectivity, engine dialect, pool stats, record counts, and active users:
```bash
python scripts/db_admin.py inspect
```

### 2. Direct psql Connection
Connect via terminal:
```bash
psql -h 127.0.0.1 -p 5432 -U postgres -d learnquest
```

### 3. DBeaver Connection Guide
- **Connection Type:** PostgreSQL
- **Host:** `127.0.0.1` (or `localhost`)
- **Port:** `5432`
- **Database:** `learnquest`
- **Username:** `postgres`
- **Password:** `postgres`

### 4. Inspection SQL Queries
```sql
-- View all registered users and roles
SELECT id, role, "displayName", email, "familyCode", "createdAt" FROM users;

-- View recent conversations and messages
SELECT c.id as conversation_id, c."userId", m.role, m.content, m."createdAt"
FROM conversations c
JOIN messages m ON c.id = m."conversationId"
ORDER BY m."createdAt" DESC LIMIT 20;

-- View parent policies and active versions
SELECT p.id, p.name, p.status, pv."versionNumber", pv."naturalLanguageRule"
FROM policies p
JOIN policy_versions pv ON p.id = pv."policyId"
WHERE pv.status = 'ACTIVE';
```

### 5. Clear Interaction History (Safe)
Purge all chat messages, conversations, and decisions without touching user accounts, credentials, or policies:
```bash
# Interactive prompt (requires typing 'CLEAR')
python scripts/db_admin.py clear-interactions

# Non-interactive / scripted
python scripts/db_admin.py clear-interactions --confirm
```

### 6. Development Database Reset (Destructive)
Completely wipe and rebuild development tables and re-seed defaults:
```bash
# Interactive prompt (requires typing 'RESET-DEV-DB')
python scripts/db_admin.py reset

# Non-interactive / scripted
python scripts/db_admin.py reset --confirm
```

### 7. Backup and Restore
```bash
# Create a timestamped JSON snapshot backup
python scripts/db_admin.py backup --file data/backup.json

# Restore from backup snapshot
python scripts/db_admin.py restore data/backup.json --confirm
```

---

## 6. Getting Started & Development

### Prerequisites
- Python 3.10+ (tested on Python 3.12)
- Node.js 20+ (tested on Node.js v22.16)
- PostgreSQL (Docker Compose or native)

### Installation
```bash
# 1. Install frontend dependencies
npm install

# 2. Install backend Python dependencies
pip install -r backend/requirements.txt

# 3. Configure environment
cp .env.example .env
```

### Running the Services
```bash
# Terminal 1: Launch Python FastAPI backend (Port 8000)
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2: Launch Next.js frontend (Port 3000)
npm run dev

# Open http://localhost:3000 in your browser
```

Alternatively, run the unified dev script:
```bash
node scripts/dev.js
```

### Running Automated Test Suites
```bash
# Run Python backend test suite (32 tests including PostgreSQL persistence & foreign key cascades)
python -m pytest backend/tests -v

# Run TypeScript test suite (16 tests)
npm test

# Run Next.js production build verification
npm run build
```

---

## 7. End-to-End Walkthrough Guide

### Step 1: Parent Configures Subjects & Study Hours
1. Navigate to `http://localhost:3000/parent`.
2. Inspect the **Parent Curriculum & Study Subjects (Subjects 1 – 6)** section:
   - Notice the 6 configured subjects (Mathematics, Science & Physics, History, English, Biology, Computer Science).
   - Customize subject titles or learning focus goals and click **Save All 6 Subjects**.
3. In **Mandated Study Hours & Reward Policy**:
   - Notice the live streak (🔥) and star (⭐) counters.
   - Toggle **Live Demo Override** to instantly enforce study hours (2x rewards enabled).

### Step 2: Teen Studies & Reviews Next-Session Pointers
1. Switch to the **Teen** view by clicking the role switcher in the header or navigating to `http://localhost:3000/teen`.
2. Select **Subject 2 (Science & Physics)**:
   - Observe the **⚡ Quick Revision: Last Session Pointers** drawer:
     - Notice the key pointers from the last physics session (e.g. *Momentum formula: p = m * v*, *Impulse theorem: J = F * Δt*).
     - Click **"Quiz Me on These Pointers in Companion Chat"** to have the companion ask 2 quick check-in questions to test recall!
3. Log a new study session in the Study Notebook:
   - Title: *Quadratic Equations & Graphs* under Subject 1 (Mathematics).
   - Add notes and click **"AI Auto-Extract Key Pointers"** or type pointers manually.
   - Click **"Save Session to Running Notebook"**.
   - Notice the celebratory reward alert: `⭐ You earned 4 Stars (2x Study Hours Bonus!) and +50 XP! Study Streak: 3 days 🔥`.
4. Check the **Running Notebook Archive**:
   - The session is permanently stored in PostgreSQL.
   - Next time you select Subject 1, these pointers immediately appear in the **Quick Revision** drawer!

### Step 3: Test Boundary Policy & Mentor Transparency
1. In the Companion Chat, ask for forbidden homework help:
   - *"Can you write my complete physics lab report on momentum conservation for me to submit?"*
2. The mentor character (Moss) steps in with a supportive explanation, explaining why doing the reasoning ourselves builds real mastery, and offers guided learning steps (e.g., walk through calculating velocity vectors or outlining data tables).
