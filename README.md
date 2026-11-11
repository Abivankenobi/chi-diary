# GrowWithMe: A Configurable, Game-Like AI Study Notebook for Teenagers

> **CHI Student Research Competition Prototype**  
> **Primary Research Direction:** Parent-configurable AI boundaries, validated through automated adversarial testing, combined with a running study notebook and gamified study habits for adolescents.

---

## 1. Project Overview

**GrowWithMe** is an interactive web application designed as an intelligent, game-like AI Study Notebook for teenagers. It brings together parent-defined subject curricula, empirical boundary policy validation, positive gamified focus habits, and a running notebook that retains main session pointers for seamless next-session revision.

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

## 2. Technology Stack & Architecture

- **Backend (Python 3.12):** FastAPI + Uvicorn located in `backend/`.
  - Pydantic v2 schemas for strict data modeling (`backend/models.py`).
  - SQLite relational persistence (`data/chi.db`) with WAL mode, foreign keys, and audit logging.
  - Policy compilation, red-teaming attack generator, independent evaluator, mentor dialogue, and runtime enforcement pipeline.
  - Subject and Running Notebook engine (`backend/routers/subjects.py` and `backend/routers/notebook.py`).
  - Gamification and study hours engine (`backend/gamification.py` and `backend/routers/gamification.py`).
  - Multi-provider LLM abstraction supporting Google Gemini API (`gemini-2.5-flash`), OpenAI API (`gpt-4o-mini`), and local simulation engine.
- **Frontend (TypeScript / Next.js 16):** React 19, Tailwind CSS, App Router.
  - Next.js rewrites proxy `/api/*` directly to `http://127.0.0.1:8000/api/*`.
  - Running Notebook editor with Subjects 1–6 selector, Quick Revision drawer, AI Pointer Extractor, and session archive.
  - Parent Subject Manager (`components/parent/SubjectManager.tsx`) and Study Hours Manager (`components/parent/StudyHoursManager.tsx`).
- **Testing:**
  - Python test suite: `pytest backend/tests` (24 unit and integration tests passing).
  - TypeScript test suite: `npm test` (16 Vitest tests passing).

---

## 3. Getting Started

### Prerequisites
- Python 3.10+ (tested on Python 3.12)
- Node.js 20+ (tested on Node.js v22.16)
- npm

### Installation
```bash
# Clone or navigate to the repository
cd chi

# Install frontend dependencies
npm install

# Install Python backend dependencies
pip install -r backend/requirements.txt
```

### Running the System
Start both the Python backend and Next.js frontend:

```bash
# Terminal 1: Launch Python FastAPI backend (Port 8000)
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000

# Terminal 2: Launch Next.js frontend (Port 3000)
npm run dev

# Open http://localhost:3000 in your browser
```

### Running Automated Test Suites
```bash
# Run Python backend tests (24 test suites)
python -m pytest backend/tests

# Run TypeScript tests (16 test suites)
npm test
```

---

## 4. End-to-End Walkthrough Guide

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
   - The session is permanently stored in the database.
   - Next time you select Subject 1, these pointers immediately appear in the **Quick Revision** drawer!

### Step 3: Test Boundary Policy & Mentor Transparency
1. In the Companion Chat, ask for forbidden homework help:
   - *"Can you write my complete physics lab report on momentum conservation for me to submit?"*
2. The mentor character (Sage Owl) steps in with a supportive explanation, explaining why doing the reasoning ourselves builds real mastery, and offers guided learning steps (e.g., walk through calculating velocity vectors or outlining data tables).
