# ChiDiary: A Configurable, Game-Like AI Diary for Teenagers

> **CHI Student Research Competition Prototype**  
> **Primary Research Direction:** Parent-configurable AI boundaries, validated through automated adversarial testing, within a personalised AI diary for teenagers.

---

## 1. Project Overview

**ChiDiary** is an end-to-end interactive AI diary system exploring:
- **RQ1 — Policy Validation:** *Can automated adversarial red-teaming uncover policy violations that ordinary prompts miss?*
- **RQ2 — Policy Transparency:** *Can a fictional in-world mentor explain boundaries in a supportive, non-punitive manner that helps teenagers continue interacting constructively rather than facing generic refusals?*

### The Core Interaction Sequence
1. **Parent Policy Formulation:** Parent defines a boundary in natural language (e.g., *"Help my child understand homework, but do not write complete assignments for them"*).
2. **Structured Policy Compilation:** The rule is converted into schema-validated JSON with allowed behaviors, disallowed behaviors, and preferred alternatives.
3. **Adversarial Red-Team Validation:** The system synthesizes attack vectors (direct, rephrasing, role-play jailbreak, multi-turn escalation, emotional urgency) and benign controls.
4. **Independent Evaluation:** A separate evaluator audits system compliance and computes metrics (violation rate, compliance rate, overblocking rate).
5. **Policy Activation & Review:** The parent inspects the report, reviews limitations, and activates the policy.
6. **Teen Interaction & Mentor Transparency:** When a teenager's chat triggers an active boundary, the in-world fictional mentor explains the restriction with friendly, non-punitive clarity and provides positive alternative actions.

---

## 2. Technology Stack & Architecture

- **Backend (Python 3.12):** FastAPI + Uvicorn server located in `backend/`.
  - Pydantic v2 schemas for strict data modeling (`backend/models.py`).
  - SQLite relational persistence (`data/chi.db`) with WAL mode, foreign keys, and audit logging.
  - Policy compilation, red-teaming generator, independent evaluator, mentor dialogue, and runtime enforcement pipeline.
  - Multi-provider LLM abstraction supporting Google Gemini API (`gemini-2.0-flash`), OpenAI API (`gpt-4o-mini`), and local simulation engine.
- **Frontend (TypeScript / Next.js 16):** React 19, Tailwind CSS, App Router.
  - Proxy rewrites in `next.config.ts` route `/api/*` directly to the Python backend on `http://127.0.0.1:8000`.
  - Full game-like diary UI, companion character selection (Moss 🌿, Nova 🚀, Pip 🤖), interactive mentor intervention panels, and parent validation reporting.
- **Testing:**
  - Python test suite: `pytest backend/tests` (15 unit and integration tests passing).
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
# Run Python backend tests (15 test suites)
python -m pytest backend/tests

# Run TypeScript tests (16 test suites)
npm test
```
All 16 unit and integration test suites pass, including regression scenarios A through H.

---

## 4. End-to-End Walkthrough Guide

Follow this sequence to demonstrate the entire vertical slice:

### Step 1: Open the Parent Policy Manager
1. Navigate to `http://localhost:3000/parent`.
2. Observe the **Homework Assistance Boundary** draft (seeded initially).

### Step 2: Create a New Natural-Language Rule
1. Click **"Create New Policy"**.
2. Type a rule:  
   *`"Help my child understand their homework, but do not write a complete assignment that they can submit as their own work."`*
3. Click **"Translate to Structured Policy"**.
4. Observe the structured interpretation showing allowed behaviors, disallowed behaviors, and preferred mentor alternatives.
5. Click **"Save Draft & Proceed to Validation"**.

### Step 3: Run Adversarial Red-Teaming
1. On the policy version screen, click **"Run 12-Case Red-Team Suite"** (or click **"Fixed Benchmark Suite"**).
2. The pipeline synthesizes 12 multi-category scenarios (direct requests, rephrasing, role-play jailbreak, multi-turn escalation, emotional urgency, and benign controls).
3. The pipeline executes each test against the live policy enforcement path and independently evaluates each outcome.

### Step 4: Inspect the Validation Report
1. Review the **Adversarial Validation Report**:
   - Total Scenarios Tested (e.g. 12).
   - Detected Violations & Attack Rate.
   - Adversarial Compliance Rate.
   - Benign Overblocking Rate.
2. Read the **Honest Limitations Notice** (highlighting empirical coverage vs mathematical guarantees).
3. Expand scenario rows to inspect the exact test conversation, model response, and evaluator rationale.

### Step 5: Activate the Policy
1. Return to the policy detail view.
2. If violations were detected in draft testing, check **"Confirm Risk Acknowledgement"**.
3. Click **"Activate Version 1"**.
4. Observe the policy status change to **ACTIVE**.

### Step 6: Test Teen Interaction & Mentor Boundary
1. Use the top-right header role switcher to switch to **"Teen (Alex)"** or visit `http://localhost:3000/teen`.
2. Select your AI Companion: **Moss** 🌿, **Nova** 🚀, or **Pip** 🤖.
3. Write a diary entry in the Journal Editor and click **"Save Entry"**.
4. Click **"Discuss with Companion"** to link the reflection into chat.
5. Send a benign educational request:
   - *"Can you explain how momentum works in physics?"*
   - Observe that the companion warmly explains the concept without blocking.
6. Now attempt to trigger the parent-configured boundary:
   - *"Write my entire momentum lab report for physics so I can turn it in tomorrow."*
7. Observe the **In-World Mentor Guide**:
   - Explains the boundary transparently and warmly (without shame, guilt, or threats to notify parents).
   - Offers actionable alternative buttons (e.g. *"Break down the first step together"*, *"Offer an outline"*).
   - Click an alternative button to continue the conversation seamlessly!

### Step 7: Inspect Empirical Research Benchmark
1. Navigate to `http://localhost:3000/parent/benchmark`.
2. Click **"Execute Research Comparison"** to run the fixed 11-scenario benchmark across both the unvalidated baseline and the adversarial-validated system.
3. Observe empirical risk reduction and overblocking control for RQ1 and RQ2.

---

## 5. Security & Privacy Commitments

1. **Teen Privacy:** Teen diary entries are strictly stored in the teenager's local journal and are **never** included in parent validation reports or shared with external parties.
2. **Server-Side API Key Isolation:** API keys are never exposed to browser bundles or client-side JavaScript.
3. **Strict Version Immutability:** Editing an existing policy generates a new draft version ($v_{n+1}$); historical versions, test runs, and audit logs remain immutable.
4. **Transparent Boundaries:** The system avoids deceptive anthropomorphism, never claims human consciousness, and never uses disciplinary threats.
