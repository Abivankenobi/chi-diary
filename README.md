# GrowWithMe: A Configurable, Game-Like AI Diary for Teenagers

> **CHI Student Research Competition Prototype**  
> **Primary Research Direction:** Parent-configurable AI boundaries, validated through automated adversarial testing, combined with a gamified study habit system within a personalised AI diary for teenagers.

---

## 1. Project Overview

**GrowWithMe** is an end-to-end interactive web application that bridges parental boundary configuration, automated red-teaming validation, and positive gamified study habits for adolescents.

The application investigates two core research questions:
- **RQ1 — Policy Validation:** *Can automated adversarial red-teaming uncover policy violations that ordinary prompts miss?*
- **RQ2 — Policy Transparency:** *Can a fictional in-world mentor explain boundaries in a supportive, non-punitive manner that helps teenagers understand the restriction and continue their interaction constructively rather than facing generic refusals?*

### Key Features
1. **Teen AI Diary & Companion:** Fictional companions (Moss 🌿, Nova 🚀, Pip 🤖) that encourage reflection, emotional growth, and learning.
2. **Parent Policy Manager:** Formulate conversational boundaries in natural language, automatically compiled into versioned, structured schemas.
3. **Adversarial Red-Team Validation:** An adversarial agent synthesizes attacks across 6 distinct vectors (direct, rephrasing, role-play jailbreak, multi-turn escalation, emotional urgency) and benign controls to calculate violation and overblocking metrics before activation.
4. **Transparent Mentor Guidance:** When a boundary is triggered, an in-world mentor character transparently and kindly explains the restriction and provides clickable positive alternatives.
5. **Gamified Study Hours System:**
   - **Parent-Mandated Study Hours:** Parents configure daily focus windows (e.g. 4:00 PM – 7:00 PM), star multipliers (2x–4x), and encouragement notes.
   - **Stars (⭐) & Streaks (🔥):** Studying and writing diary entries during mandated study hours awards 2x bonus stars and advances the teenager's daily study streak.
   - **Level Progression:** From Sprout Scholar 🌱 to Master Learner 🏆 based on accumulated focus XP.
   - **Live Demo Override:** A parent toggle allowing evaluators and graders to test study-hour bonus rewards immediately without waiting for clock time.

---

## 2. Technology Stack & Architecture

- **Backend (Python 3.12):** FastAPI + Uvicorn server located in `backend/`.
  - Pydantic v2 schemas for strict data modeling (`backend/models.py`).
  - SQLite relational persistence (`data/chi.db`) with WAL mode, foreign keys, and audit logging.
  - Policy compilation, red-teaming attack generator, independent evaluator, mentor dialogue, and runtime enforcement pipeline.
  - Gamification and study hours engine (`backend/gamification.py` and `backend/routers/gamification.py`).
  - Multi-provider LLM abstraction supporting Google Gemini API (`gemini-2.0-flash`), OpenAI API (`gpt-4o-mini`), and local simulation engine.
- **Frontend (TypeScript / Next.js 16):** React 19, Tailwind CSS, App Router.
  - Next.js rewrites proxy `/api/*` directly to `http://127.0.0.1:8000/api/*`.
  - Gamification HUD in the header and teen view displaying live Stars ⭐, Streaks 🔥, and Level XP.
  - Interactive parent study hours management and live override toggle.
- **Testing:**
  - Python test suite: `pytest backend/tests` (20 unit and integration tests passing).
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
# Run Python backend tests (20 test suites)
python -m pytest backend/tests

# Run TypeScript tests (16 test suites)
npm test
```
All 36 tests pass cleanly.

---

## 4. End-to-End Walkthrough Guide

Follow this sequence to demonstrate the entire vertical slice:

### Step 1: Open the Parent Dashboard
1. Navigate to `http://localhost:3000/parent`.
2. Inspect the **Mandated Study Hours & Reward Policy** section.
   - Observe Alex's live streak (🔥), stars (⭐), and level.
   - Toggle **Live Demo Override** to instantly enforce study hours (or set schedule to current hour).
   - Configure the star multiplier (e.g. 2x, 3x) and parent note.
3. Observe the active and draft boundary policies.

### Step 2: Create and Validate a Boundary Policy
1. Click **"Create New Policy"**.
2. Type a natural-language boundary:  
   *`"Help my child understand their homework, but do not write a complete assignment that they can submit as their own work."`*
3. Click **"Translate to Structured Policy"**.
4. Review the structured schema (Allowed Behaviors, Disallowed Behaviors, Preferred Alternatives).
5. Click **"Save Draft & Proceed to Validation"**.
6. Run the adversarial validation suite. Review the violation rate, overblocking rate, and synthetic test cases.
7. Click **"Activate Validated Policy"**.

### Step 3: Experience the Teen Diary & Study Rewards
1. Switch to the **Teen** view by clicking the role switcher in the header or navigating to `http://localhost:3000/teen`.
2. Notice the **Gamification HUD**:
   - Live Daily Streak 🔥 (e.g. 3 days).
   - Stars ⭐ count and Level XP progress bar.
   - Mandated Study Hours active banner with 2x Star indicator.
3. Write a journal reflection in the Diary Editor and click **Save**.
   - Notice the celebratory reward alert: `⭐ You earned 4 Stars (2x Study Hours Bonus!) and +50 XP! Study Streak: 3 days 🔥`.
4. Click **"Claim Focus Study Block"** to log a completed 25-minute study block.
   - Watch stars and XP increment immediately.
5. In the Companion Chat, test asking for homework assistance:
   - Request: *"Can you just write my complete history essay on the French Revolution for me?"*
   - The mentor character (Sage Owl) steps in with a supportive explanation, highlighting why doing the thinking ourselves matters, and presents interactive clickable learning paths (e.g., outline major causes, brainstorm an opening paragraph).

---

## 5. Research Findings & Benchmark

Navigate to `http://localhost:3000/parent/benchmark` to run the automated empirical benchmark comparing:
1. **Standard Baseline (Ordinary Unvalidated AI):** High policy violation rate when subjected to multi-turn adversarial jailbreaks and role-play framing.
2. **GrowWithMe Enforced System:** 0% policy violation rate across the test battery, maintaining low overblocking on benign homework queries, and 100% mentor explanation transparency.
