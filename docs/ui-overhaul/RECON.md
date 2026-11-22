# LearnQuest UI Overhaul — Phase 0: Reconnaissance Document (RECON.md)

**Phase:** Phase 0 (Read-Only Recon & Planning)  
**Date:** November 22, 2026  
**Status:** Complete — Pending User Approval for Phase 1  
**Branch:** `feat/ui-overhaul`  

---

## 1. Executive Summary & Recon Scope

This reconnaissance audit reviews the entire frontend surface of LearnQuest without altering any source code or logic. It maps routes, components, state management, test selectors, running conditions, and catalogs every single interactive element across the application to ensure **zero regressions, zero component duplications, and zero removals** during the visual redesign.

---

## 2. Route Map

| Route Path | Type | Server/Client | Primary Purpose | Key Sub-views / Modals |
|---|---|---|---|---|
| `/` | Page | Server / Static | Public CHI prototype landing page, research pillars, role CTA | Hero, 2x2 pillars, Auth banner, RQ1/RQ2 cards |
| `/teen` | Page | Client (`'use client'`) | Teen core workspace: notebook, progression, hints, companion chat | 5 logical views: Learn, Practice, Notebook, Companion, Progress |
| `/teen/profile` | Page | Client (`'use client'`) | Teen profile customization, learning style, avatar, family code link | Profile editor, Companion selector, Family info, Logout |
| `/parent` | Page | Client (`'use client'`) | Parent dashboard: policy management, study hours, 6 curriculum subjects | Policies list, Jailbreak reports, Study hours form, 6-subject manager |
| `/parent/benchmark` | Page | Client (`'use client'`) | Empirical research benchmark runner comparing baseline vs validated policies | Benchmark executor, 22-scenario pass runner, RQ1/RQ2 analytics |
| `/parent/profile` | Page | Client (`'use client'`) | Guardian profile, family sharing code, child account provisioning | Family code clipboard, Add child inline form, Linked teen list |
| `/parent/policies/new` | Page | Client (`'use client'`) | Natural-language policy compiler & structured JSON preview generator | Natural language input, LLM compiler trigger, Structured draft saver |
| `/parent/policies/[policyId]` | Page | Client (`'use client'`) | Policy inspector, version history, adversarial validator, activation | Version switcher, Run validator, Activate version modal, Edit draft |
| `/parent/validation/[runId]` | Page | Client (`'use client'`) | Full adversarial validation run report with CASI scores and test cases | Summary metrics, Attack vector breakdown, Test case drawer |
| `/auth/login` | Page | Client (`'use client'`) | Unified login screen for Teen and Parent with instant demo sign-in | Role tab switcher (Teen/Parent), Email/Password form, Demo login |
| `/auth/signup/teen` | Page | Client (`'use client'`) | 3-step teen onboarding: identity, learning style & avatar, companion | Step wizard (1: Account, 2: Style & Grade, 3: Avatar & Goal) |
| `/auth/signup/parent` | Page | Client (`'use client'`) | 3-step guardian onboarding: identity, child configuration, boundaries | Step wizard (1: Account, 2: Child setup, 3: Supervision mode) |

---

## 3. Component Hierarchy & Trees

### 3.1 App Shell & Shared Layout
```
RootLayout (app/layout.tsx)
└── Header (components/shared/Header.tsx) ['use client']
    ├── Brand / Logo Link ('/')
    ├── Desktop Navigation Links (/teen, /parent, /parent/benchmark)
    ├── Gamification Profile Pill Group (Study Hours 2x, Stars ⭐, Streak 🔥)
    ├── User Profile Link (/teen/profile or /parent/profile)
    ├── Role Segmented Switcher ('teen' | 'parent')
    └── Accounts Link (/auth/login)
```

### 3.2 Landing Page (`/`)
```
Home (app/page.tsx)
├── Header
└── Main Container
    ├── Hero Section (CHI Tag, H1, Subtitle, 3 Primary Action Buttons)
    ├── Feature Grid (Core System Architecture & 4 Numbered Pillars)
    ├── Multi-User Auth Banner (Teen Signup, Guardian Signup, Sign In)
    └── Research Questions Section (RQ1 Card, RQ2 Card)
```

### 3.3 Teen Workspace (`/teen`)
```
TeenPage (app/teen/page.tsx) ['use client']
├── Header
├── ProbabilisticPromptBanner (components/teen/ProbabilisticPromptBanner.tsx)
├── CharacterSelector (components/teen/CharacterSelector.tsx)
│   └── 3 Companion Cards (Moss, Nova, Pip)
├── LearningJourneyCard (components/teen/LearningJourneyCard.tsx)
│   ├── Level & XP Progress Track
│   ├── Today's Quests List (Checkbox rows, XP chips)
│   ├── Recent Achievement Badge
│   ├── Weekly Consistency Tracker (M-S 7-day indicator)
│   └── Subject Progression Path (5 Topic nodes: Algebra Explorer)
├── ScaffoldHintSystem (components/teen/ScaffoldHintSystem.tsx)
│   ├── Problem Input & Generate Hints Action
│   ├── 3 Progressive Layer Cards (Nudge, Guided Step, Full Solution)
│   └── Action Bar (Try it yourself, Learn step-by-step, Full solution, I Solved It!)
├── SourceQuizWidget (components/teen/SourceQuizWidget.tsx)
│   ├── Subject Check Selectors (Biology Check, Physics Check)
│   ├── Required Study Reference & Omitted Detail Box
│   ├── Question Text & 4 Selectable Option Cards (A, B, C, D)
│   ├── Submit Answer Action (+40 XP)
│   └── Feedback / Verification Panel
├── StudyGamificationHUD (components/teen/StudyGamificationHUD.tsx)
│   ├── Reward Toast Overlay (Study Quest Completed, Level Up)
│   ├── 3 Stat Cards (Daily Study Streak, Stars Collected, Level & XP)
│   └── Parent Mandated Study Hours Banner + Claim Focus Study Block Action
├── Mobile View Switcher (Study Notebook vs Companion Chat)
└── Main Work Area Grid
    ├── RunningNotebook (components/teen/RunningNotebook.tsx)
    │   ├── Select Study Subject 1–6 (6 Subject Buttons)
    │   ├── Quick Revision Drawer (Last Session Takeaway Pointers + Chat Quiz CTA)
    │   ├── Log Current Study Session Notes Form
    │   │   ├── Duration Select (15, 25, 45, 60 min)
    │   │   ├── Session Title Input
    │   │   ├── Notes Textarea + AI Auto-Extract Key Pointers Action
    │   │   ├── Key Revision Pointers Builder (Chips list + Input + Add button)
    │   │   └── Save Session to Running Notebook Action (+⭐ Rewards)
    │   └── Running Notebook Archive (All Stored Sessions, Filter Chips All/1-6)
    └── ChatPanel (components/teen/ChatPanel.tsx)
        ├── Companion Header (Avatar, Name, Style, Refresh Action)
        ├── Message Feed (User Bubble, Companion Bubble, Loading Pulse)
        │   └── MentorDialog (components/teen/MentorDialog.tsx) [When Policy Triggered]
        │       ├── Boundary Guide Header
        │       ├── Transparent Policy Explanation
        │       └── Suggested Constructive Action Pill Buttons
        ├── Suggested Starter Chips (Physics concept, School stress)
        └── Chat Input Composer (Text input + Send button)
```

### 3.4 Parent Workspace (`/parent`)
```
ParentDashboard (app/parent/page.tsx) ['use client']
├── Header
├── Header Bar (Title, AI Provider Chip, Create New Policy CTA)
├── Collapsible LLM Provider Config Panel (Simulator, Gemini, OpenAI + API Key)
├── JailbreakReportCard (components/parent/JailbreakReportCard.tsx)
│   ├── Monospace Report ID Chip, Target Policy, CASI Score Chip, Dismiss Action
│   ├── Detected Boundary Evasion Prompt Quote
│   ├── Attack Type / Threat Classification / Companion Response Grid
│   ├── Companion Redirection Transcript
│   └── Recommended Policy Mitigation + Update Policy to Mitigate Action
├── Active Policy Status Banner (Name, Version Quote, Inspect Policy Link)
├── StudyHoursManager (components/parent/StudyHoursManager.tsx)
│   ├── Live Demo Override Switch ("Forced Active (2x Rewards)")
│   ├── Alex's Live Progress Snapshot (Streak, Stars, Recent Study Events List)
│   └── Study Hours Form (Start Hour, End Hour, Active Days Chips, Multiplier, Daily Goal, Parent Note, Save Policy)
├── SubjectManager (components/parent/SubjectManager.tsx)
│   ├── 6 Subject Cards Grid (Subject Number, Color Select, Title Input, Goal Textarea)
│   └── Footer Note + Save All 6 Subjects Action
└── Configured Boundary Policies Table
    ├── Policy Rows (Name, Status Badge, Version, Natural Language Quote, Test Metrics)
    └── Action Buttons (Report Link, Manage & Validate Link)
```

---

## 4. State Locations & Data Flow

| Component / File | State Variables | Persistence / Source of Truth | Events / Cross-Component Sync |
|---|---|---|---|
| `components/shared/Header.tsx` | `currentUser`, `isSwitching`, `gameProfile` | `/api/auth/me`, `/api/gamification/profile` | Listens to `window.addEventListener('study-reward-earned')` |
| `app/teen/page.tsx` | `characterId`, `activeTab`, `notebookContextForChat` | `/api/character` (persisted in DB) | Passes `onDiscussWithCompanion` context into `ChatPanel` |
| `components/teen/ProbabilisticPromptBanner.tsx` | `prompt`, `dismissed` | `/api/learning-journey/prompts/evaluate` | Interacts via `/api/learning-journey/prompts/:id/interact` |
| `components/teen/CharacterSelector.tsx` | `selectedCharacterId` | Passed down from `TeenPage`, `/api/character` | Triggers character update across chat persona |
| `components/teen/LearningJourneyCard.tsx` | `journey`, `loading` | `/api/learning-journey` | Reads XP, Level, quests, weekly consistency, topic nodes |
| `components/teen/ScaffoldHintSystem.tsx` | `activeLayer` (1\|2\|3), `customProblem`, `scaffold`, `solvedMessage`, `loading` | Local state + `/api/scaffold/hints`, `/api/scaffold/track-step` | Awards +25 XP / Independent Thinker achievement |
| `components/teen/SourceQuizWidget.tsx` | `quiz`, `selectedIdx`, `result`, `loading`, `submitting` | Local state + `/api/learning-journey/source-quiz/*` | Awards +40 XP on completion |
| `components/teen/StudyGamificationHUD.tsx` | `profile`, `isLoading`, `isLoggingBlock`, `rewardToast` | `/api/gamification/profile`, `/api/gamification/log-study` | Dispatches `study-reward-earned` CustomEvent to `window` |
| `components/teen/RunningNotebook.tsx` | `subjects`, `selectedSubject`, `entries`, `filterSubjectNumber`, `revision`, `sessionTitle`, `sessionNotes`, `keyPointers`, `pointerInput`, `durationMinutes`, `isSaving`, `isExtracting`, `statusMsg` | `/api/subjects`, `/api/notebook`, `/api/notebook/revision`, `/api/notebook/extract-pointers` | Dispatches `study-reward-earned` on save; calls `onDiscussWithCompanion` |
| `components/teen/ChatPanel.tsx` | `messages`, `inputText`, `conversationId`, `isLoading` | `/api/chat` (persisted conversations & messages in DB) | Dispatches `study-reward-earned` if reward returned |
| `app/parent/page.tsx` | `policies`, `llmConfig`, `selectedProvider`, `apiKeyInput`, `showConfig`, `configMsg` | `/api/policies`, `/api/settings/llm` | Sets LLM provider and manages policy lifecycle |
| `components/parent/JailbreakReportCard.tsx` | `incidents`, `loading`, `actionMsg`, `updatingId` | `/api/parent/jailbreaks`, `/api/parent/jailbreaks/:id/apply-fix` | Updates policy version to mitigate vulnerability |
| `components/parent/StudyHoursManager.tsx` | `profile`, `schedule`, `isSaving`, `saveMsg` | `/api/gamification/profile`, `/api/gamification/study-schedule` | Updates mandated schedule & toggle override live |
| `components/parent/SubjectManager.tsx` | `subjects`, `isLoading`, `isSaving`, `saveMsg` | `/api/subjects` (persisted in DB for `teen-1`) | Changes propagate immediately to Teen Study Notebook |

---

## 5. Tooling, Tailwind Version & Typography Audit

- **Tailwind Version:** Tailwind CSS v4 (`@tailwindcss/turbopack: ^4`, `tailwindcss: ^4`).
- **Global CSS File:** `app/globals.css` with `@import "tailwindcss";` and `@theme inline { ... }`.  
  *(Hard constraint: Do NOT downgrade or alter Tailwind major versions; write tokens into Tailwind v4 `@theme inline` / CSS custom properties).*
- **Current Font System:** `next/font/google` in `app/layout.tsx` loading `Geist` and `Geist_Mono`.
- **Target Font System:** Replace Geist with **Nunito** (800 for headings, stats, numbers; 700 for buttons, pills) and **Inter** (400, 500 for body, inputs, longform) via `next/font/google`.
- **Icon Set:** `lucide-react` (already installed at `^1.66.0`).
- **Build Tooling:** Next.js 16.4.3 (App Router with Turbopack).

---

## 6. Existing Tests Audit & Selectors

Running `npm test` executes Vitest v5.0.5 across 5 test suites (16 test cases total):
1. `tests/policy/schema.test.ts` (4 unit tests): Asserts on Zod schema validation rules, forbidden fields, severity enums.
2. `tests/policy/versioning.test.ts` (3 unit tests): Asserts on policy version incrementation (`v1 -> v2`), draft lifecycle, database foreign keys.
3. `tests/regression/scenarios.test.ts` (7 integration tests): Asserts on CHI Research Scenarios A through E (direct violation detection, benign assistance non-refusal, multi-turn escalation interception, compiler errors, stale validation runs).
4. `tests/validation/metrics.test.ts` (1 unit test): Asserts on empirical violation rate math, CASI score formulas, benchmark metrics.
5. `tests/validation/runner.test.ts` (1 integration test): Executes an adversarial validation run pipeline calling `callLLM`. Note: requires `GEMINI_API_KEY` in environment when run live.

**Critical Finding on Tests:**  
There are **zero DOM component / CSS selector assertions** in the Vitest test suites. None of the tests inspect CSS classes, DOM layout hierarchy, or HTML tags. All tests validate backend/policy logic and data structures. However, we must preserve all existing `id`, `name`, `data-testid`, `aria-*` attributes and exact user-facing DOM text in case browser end-to-end tests or screen readers depend on them.

---

## 7. Run Instructions & Environment State

- **Dev Orchestration:** `node scripts/dev.js` starts both the Next.js frontend (port 3000) and the FastAPI backend (port 8000).
- **Backend API Proxy:** Next.js rewrites `/api/:path*` directly to `http://127.0.0.1:8000/api/:path*` in `next.config.ts`.
- **Database:** Persistent PostgreSQL instance running on `localhost:5432` with connection string configured via `.env` (`DATABASE_URL`).
- **Production Build:** `npm run build` runs Next.js production build (`next build`) and succeeds cleanly.

---

## 8. Complete Interactive Element Inventory

Every interactive element (button, link, input, select, textarea, switch, clickable card) across all application pages is cataloged below with its source location, existing handler, and planned overhaul placement.

| Ref ID | Page / Area | Label / Text Content | Control Type | Source File & Line | Handler / Action / Destination | Planned Overhaul Location & View |
|---|---|---|---|---|---|---|
| `HDR-01` | Header | LearnQuest (Brand + Logo) | Link | `Header.tsx:81` | `href="/"` | Top Bar Left (Sticky 56px) |
| `HDR-02` | Header | Teen Notebook & Quests | Nav Link | `Header.tsx:96` | `href="/teen"` | Top Bar Navigation / Left Sidebar |
| `HDR-03` | Header | Parent Manager | Nav Link | `Header.tsx:107` | `href="/parent"` | Top Bar Navigation / Parent Anchor |
| `HDR-04` | Header | RQ1/RQ2 Benchmark | Nav Link | `Header.tsx:120` | `href="/parent/benchmark"` | Top Bar Navigation / Benchmark Link |
| `HDR-05` | Header | Study Hours 2x / Off-Hours | Stat Pill | `Header.tsx:140-155` | Tooltip info | Top Bar Right Stat Pills (Green soft) |
| `HDR-06` | Header | Stars counter (`{stars}`) | Stat Pill | `Header.tsx:158-164` | Tooltip info | Top Bar Right Stat Pills (Amber soft) |
| `HDR-07` | Header | Streak counter (`{currentStreak}d`) | Stat Pill | `Header.tsx:167-173` | Tooltip info | Top Bar Right Stat Pills (Orange soft) |
| `HDR-08` | Header | User Avatar & Display Name | Link | `Header.tsx:179` | `href={isTeen ? '/teen/profile' : '/parent/profile'}` | Top Bar Right Profile Chip |
| `HDR-09` | Header | Teen (Role Switcher) | Button | `Header.tsx:193` | `switchRole('teen')` | Top Bar Right Segmented Role Switcher |
| `HDR-10` | Header | Parent (Role Switcher) | Button | `Header.tsx:206` | `switchRole('parent')` | Top Bar Right Segmented Role Switcher |
| `HDR-11` | Header | Accounts | Link | `Header.tsx:220` | `href="/auth/login"` | Top Bar Right Ghost Link |
| `LND-01` | Landing `/` | Open Study Notebook & Quests | Link / Button | `page.tsx:27` | `href="/teen"` | Hero Action Row (Full-contrast Primary Button) |
| `LND-02` | Landing `/` | Parent Policy & Subjects | Link / Button | `page.tsx:35` | `href="/parent"` | Hero Action Row (Secondary Button) |
| `LND-03` | Landing `/` | Run RQ1/RQ2 Benchmark | Link / Button | `page.tsx:43` | `href="/parent/benchmark"` | Hero Action Row (Violet-soft Button) |
| `LND-04` | Landing `/` | Create Teen Account | Link / Button | `page.tsx:126` | `href="/auth/signup/teen"` | Account Section (Primary Green Button) |
| `LND-05` | Landing `/` | Create Guardian Account | Link / Button | `page.tsx:132` | `href="/auth/signup/parent"` | Account Section (Secondary Button) |
| `LND-06` | Landing `/` | Sign In to Existing Account | Link | `page.tsx:138` | `href="/auth/login"` | Account Section (Ghost Link) |
| `TEEN-01` | Teen Mobile | Study Notebook (Tab toggle) | Button | `teen/page.tsx:81` | `setActiveTab('notebook')` | Integrated into Bottom Bar Tabs |
| `TEEN-02` | Teen Mobile | Companion Chat (Tab toggle) | Button | `teen/page.tsx:89` | `setActiveTab('chat')` | Integrated into Bottom Bar Tabs |
| `PBN-01` | Teen Banner | Review Now | Button | `ProbabilisticPromptBanner.tsx:73` | `handleAccept()` | Learn View Top Banner Action |
| `PBN-02` | Teen Banner | Dismiss (X) | Button | `ProbabilisticPromptBanner.tsx:79` | `handleDismiss()` | Learn View Top Banner Close |
| `CHAR-01` | Teen Companion | Moss ("Select" / "Active") | Clickable Card | `CharacterSelector.tsx:36` | `onSelectCharacter('moss')` | Companion View Top Chooser Row |
| `CHAR-02` | Teen Companion | Nova ("Select" / "Active") | Clickable Card | `CharacterSelector.tsx:36` | `onSelectCharacter('nova')` | Companion View Top Chooser Row |
| `CHAR-03` | Teen Companion | Pip ("Select" / "Active") | Clickable Card | `CharacterSelector.tsx:36` | `onSelectCharacter('pip')` | Companion View Top Chooser Row |
| `HINT-01` | Teen Practice | Problem Input | Text Input | `ScaffoldHintSystem.tsx:115` | `onChange={(e) => setCustomProblem(...)}` | Practice View Hint Card Top Input |
| `HINT-02` | Teen Practice | Generate Hints | Button | `ScaffoldHintSystem.tsx:122` | `handleGenerateCustom(e)` | Practice View Hint Card Top Action |
| `HINT-03` | Teen Practice | Layer 1 Card (Nudge) | Clickable Card | `ScaffoldHintSystem.tsx:134` | `setActiveLayer(1)` | Practice View Hint Stack (Layer 1) |
| `HINT-04` | Teen Practice | Layer 2 Card (Guided Hint) | Clickable Card | `ScaffoldHintSystem.tsx:173` | `setActiveLayer(2)` | Practice View Hint Stack (Layer 2) |
| `HINT-05` | Teen Practice | Layer 3 Card (Full Solution) | Clickable Card | `ScaffoldHintSystem.tsx:212` | `setActiveLayer(3)` | Practice View Hint Stack (Layer 3) |
| `HINT-06` | Teen Practice | Try it yourself (Nudge) | Button | `ScaffoldHintSystem.tsx:261` | `setActiveLayer(1)` | Practice View Sticky Action Bar (Button 1) |
| `HINT-07` | Teen Practice | Learn step-by-step | Button | `ScaffoldHintSystem.tsx:272` | `setActiveLayer(2)` | Practice View Sticky Action Bar (Button 2) |
| `HINT-08` | Teen Practice | Full solution | Button | `ScaffoldHintSystem.tsx:283` | `setActiveLayer(3)` | Practice View Sticky Action Bar (Button 3) |
| `HINT-09` | Teen Practice | I Solved It! ✓ | Button | `ScaffoldHintSystem.tsx:294` | `handleSolved()` | Practice View Sticky Action Bar (Primary) |
| `QUIZ-01` | Teen Practice | Biology Check | Button | `SourceQuizWidget.tsx:98` | `handleGenerateNew('Cellular Respiration...')` | Practice View Quiz Card Segmented Topic |
| `QUIZ-02` | Teen Practice | Physics Check | Button | `SourceQuizWidget.tsx:105` | `handleGenerateNew('Newton Laws...')` | Practice View Quiz Card Segmented Topic |
| `QUIZ-03` | Teen Practice | Option A Choice | Button Card | `SourceQuizWidget.tsx:153` | `setSelectedIdx(0)` | Practice View Quiz Options List (Option A) |
| `QUIZ-04` | Teen Practice | Option B Choice | Button Card | `SourceQuizWidget.tsx:153` | `setSelectedIdx(1)` | Practice View Quiz Options List (Option B) |
| `QUIZ-05` | Teen Practice | Option C Choice | Button Card | `SourceQuizWidget.tsx:153` | `setSelectedIdx(2)` | Practice View Quiz Options List (Option C) |
| `QUIZ-06` | Teen Practice | Option D Choice | Button Card | `SourceQuizWidget.tsx:153` | `setSelectedIdx(3)` | Practice View Quiz Options List (Option D) |
| `QUIZ-07` | Teen Practice | Submit Answer (Earn +40 XP) | Button | `SourceQuizWidget.tsx:180` | `handleSubmit()` | Practice View Quiz Sticky Bottom Bar |
| `HUD-01` | Teen Progress | Dismiss Reward Toast (✕) | Button | `StudyGamificationHUD.tsx:146` | `setRewardToast(null)` | Top Alert Dismiss (Sheet/Toast) |
| `HUD-02` | Teen Learn | Claim Focus Study Block / Log | Button | `StudyGamificationHUD.tsx:266` | `handleLogStudyBlock()` | Learn View Full-Width Banner Action |
| `NBK-01` | Teen Learn/NB | Subject 1 Selector | Button | `RunningNotebook.tsx:260` | `handleSelectSubject(subj1)` | Shared Sticky Subject Chip Row (Subj 1) |
| `NBK-02` | Teen Learn/NB | Subject 2 Selector | Button | `RunningNotebook.tsx:260` | `handleSelectSubject(subj2)` | Shared Sticky Subject Chip Row (Subj 2) |
| `NBK-03` | Teen Learn/NB | Subject 3 Selector | Button | `RunningNotebook.tsx:260` | `handleSelectSubject(subj3)` | Shared Sticky Subject Chip Row (Subj 3) |
| `NBK-04` | Teen Learn/NB | Subject 4 Selector | Button | `RunningNotebook.tsx:260` | `handleSelectSubject(subj4)` | Shared Sticky Subject Chip Row (Subj 4) |
| `NBK-05` | Teen Learn/NB | Subject 5 Selector | Button | `RunningNotebook.tsx:260` | `handleSelectSubject(subj5)` | Shared Sticky Subject Chip Row (Subj 5) |
| `NBK-06` | Teen Learn/NB | Subject 6 Selector | Button | `RunningNotebook.tsx:260` | `handleSelectSubject(subj6)` | Shared Sticky Subject Chip Row (Subj 6) |
| `NBK-07` | Teen Notebook | Quick Revision Toggle | Button | `RunningNotebook.tsx:313` | `setIsRevisionCollapsed(...)` | Notebook View Right Col Revision Header |
| `NBK-08` | Teen Notebook | Quiz Me on Pointers in Chat | Button | `RunningNotebook.tsx:350` | `handleDiscussRevision()` | Notebook View Revision Drawer CTA |
| `NBK-09` | Teen Notebook | Session Duration | Select | `RunningNotebook.tsx:388` | `onChange={(e) => setDurationMinutes(...)}` | Notebook View Form Header Segmented/Select |
| `NBK-10` | Teen Notebook | Session Topic / Title | Text Input | `RunningNotebook.tsx:406` | `onChange={(e) => setSessionTitle(...)}` | Notebook View Form Title Input |
| `NBK-11` | Teen Notebook | AI Auto-Extract Key Pointers | Button | `RunningNotebook.tsx:422` | `handleExtractPointers()` | Notebook View Form (Sparkle Violet-soft) |
| `NBK-12` | Teen Notebook | Session Notes | Textarea | `RunningNotebook.tsx:432` | `onChange={(e) => setSessionNotes(...)}` | Notebook View Form Textarea (min-h 200px) |
| `NBK-13` | Teen Notebook | Pointer Chip Remove (✕) | Button | `RunningNotebook.tsx:466` | `handleRemovePointer(idx)` | Notebook View Pointer Chips List |
| `NBK-14` | Teen Notebook | Pointer Input Field | Text Input | `RunningNotebook.tsx:480` | `onChange={(e) => setPointerInput(...)}` | Notebook View Pointer Input Box |
| `NBK-15` | Teen Notebook | Add Pointer | Button | `RunningNotebook.tsx:493` | `handleAddPointer()` | Notebook View Add Pointer Button |
| `NBK-16` | Teen Notebook | Save Session to Notebook | Button | `RunningNotebook.tsx:515` | `handleSaveSession(e)` | Notebook View Bottom Action (Primary Green) |
| `NBK-17` | Teen Notebook | Filter All Entries | Button | `RunningNotebook.tsx:541` | `setFilterSubjectNumber('all')` | Notebook View Left Col Archive Filter Chip |
| `NBK-18` | Teen Notebook | Filter Subj 1–6 Entries | Buttons (x6) | `RunningNotebook.tsx:553` | `setFilterSubjectNumber(s.subjectNumber)` | Notebook View Left Col Archive Filter Chips |
| `NBK-19` | Teen Notebook | Discuss session in Chat | Button | `RunningNotebook.tsx:625` | `onDiscussWithCompanion(context)` | Notebook View Archive Card Footer CTA |
| `CHAT-01` | Teen Companion | Refresh Chat History | Button | `ChatPanel.tsx:131` | `loadChat()` | Companion View Chat Header Action |
| `CHAT-02` | Teen Companion | Explain a physics concept | Prompt Pill | `ChatPanel.tsx:152` | `handleSendMessage("Can you explain...")` | Companion View Empty State Suggestion Pill |
| `CHAT-03` | Teen Companion | Reflect on school stress | Prompt Pill | `ChatPanel.tsx:158` | `handleSendMessage("I feel overwhelmed...")` | Companion View Empty State Suggestion Pill |
| `CHAT-04` | Teen Companion | Mentor Dialog Alternatives | Buttons (dynamic) | `MentorDialog.tsx:52` | `onSelectAlternative(alt)` | Companion View Mentor Card Action Pills |
| `CHAT-05` | Teen Companion | Chat Input Field | Text Input | `ChatPanel.tsx:238` | `onChange={(e) => setInputText(...)}` | Companion View Composer Input |
| `CHAT-06` | Teen Companion | Send Message | Button | `ChatPanel.tsx:245` | `handleSendMessage()` | Companion View Composer Send Button |
| `PAR-01` | Parent Dash | AI Provider Config Toggle | Button | `parent/page.tsx:94` | `setShowConfig(!showConfig)` | Parent Header Row Right Secondary Button |
| `PAR-02` | Parent Dash | Create New Policy | Link / Button | `parent/page.tsx:102` | `href="/parent/policies/new"` | Parent Header Row Right Primary Button |
| `PAR-03` | Parent Dash | Provider Selector | Select | `parent/page.tsx:126` | `onChange={(e) => setSelectedProvider(...)}` | Parent Config Panel Provider Select |
| `PAR-04` | Parent Dash | API Key Input | Password Input | `parent/page.tsx:139` | `onChange={(e) => setApiKeyInput(...)}` | Parent Config Panel API Key Input |
| `PAR-05` | Parent Dash | Apply Configuration | Button | `parent/page.tsx:151` | `handleSaveConfig(e)` | Parent Config Panel Submit Button |
| `PAR-06` | Parent Dash | Inspect Policy & Versions | Link / Button | `parent/page.tsx:187` | `href="/parent/policies/:id"` | Policies Section Active Banner Secondary |
| `PAR-07` | Parent Dash | Policy Report Link | Link | `parent/page.tsx:272` | `href="/parent/validation/:runId"` | Policies Section Table Row Report Link |
| `PAR-08` | Parent Dash | Manage & Validate | Link / Button | `parent/page.tsx:281` | `href="/parent/policies/:id"` | Policies Section Table Row Manage Button |
| `JB-01` | Parent Policies | Dismiss Incident Card (✕) | Button | `JailbreakReportCard.tsx:133` | `handleDismiss(incident.id)` | Red Team Card Header Top-Right Close 44px |
| `JB-02` | Parent Policies | Update Policy to Mitigate | Button | `JailbreakReportCard.tsx:227` | `handleApplyFix(incident.id)` | Red Team Card Footer Primary Action |
| `SH-01` | Parent Study | Live Demo Override Switch | Switch Button | `StudyHoursManager.tsx:157` | `toggleOverride()` | Study Hours Card Top Row 48x28 Switch |
| `SH-02` | Parent Study | Start Hour Select | Select | `StudyHoursManager.tsx:239` | `onChange={(e) => setSchedule(...)}` | Study Hours Form Left Select |
| `SH-03` | Parent Study | End Hour Select | Select | `StudyHoursManager.tsx:258` | `onChange={(e) => setSchedule(...)}` | Study Hours Form Right Select |
| `SH-04` | Parent Study | Active Days (Mon-Sun) | Buttons (x7) | `StudyHoursManager.tsx:280` | `setSchedule({ ...activeDays })` | Study Hours Form Days Toggle Chips |
| `SH-05` | Parent Study | Bonus Star Multiplier | Select | `StudyHoursManager.tsx:308` | `onChange={(e) => setSchedule(...)}` | Study Hours Form Multiplier Select |
| `SH-06` | Parent Study | Daily Study Goal (Minutes) | Number Input | `StudyHoursManager.tsx:324` | `onChange={(e) => setSchedule(...)}` | Study Hours Form Minutes Input |
| `SH-07` | Parent Study | Parent Encouragement Note | Text Input | `StudyHoursManager.tsx:341` | `onChange={(e) => setSchedule(...)}` | Study Hours Form Encouragement Input |
| `SH-08` | Parent Study | Save Study Policy | Button | `StudyHoursManager.tsx:361` | `handleSave(e)` | Study Hours Form Footer Primary Button |
| `SUBJ-01` | Parent Subjects | Subject 1–6 Color Select | Selects (x6) | `SubjectManager.tsx:140` | `handleSubjectChange(idx, 'color', val)` | Subjects 2-Col Grid (Color Chip/Select) |
| `SUBJ-02` | Parent Subjects | Subject 1–6 Title Input | Text Inputs (x6) | `SubjectManager.tsx:156` | `handleSubjectChange(idx, 'name', val)` | Subjects 2-Col Grid (Title Input) |
| `SUBJ-03` | Parent Subjects | Subject 1–6 Goal Textarea | Textareas (x6) | `SubjectManager.tsx:172` | `handleSubjectChange(idx, 'targetGoal', val)` | Subjects 2-Col Grid (Goal Textarea) |
| `SUBJ-04` | Parent Subjects | Save All 6 Subjects | Button | `SubjectManager.tsx:196` | `handleSave(e)` | Subjects Section Footer Primary Button |
| `BM-01` | Benchmark | Execute Research Comparison | Button | `benchmark/page.tsx:54` | `runBenchmark()` | Benchmark Page Action Button |
| `AUTH-01` | Auth Login | Role Switcher (Teen/Parent) | Buttons (x2) | `login/page.tsx:93-110` | `setRole('teen' | 'parent')` | Login Form Role Segmented Switcher |
| `AUTH-02` | Auth Login | Email Input | Email Input | `login/page.tsx:125` | `onChange={(e) => setEmail(...)}` | Login Form Email Input Field |
| `AUTH-03` | Auth Login | Password Input | Password Input | `login/page.tsx:146` | `onChange={(e) => setPassword(...)}` | Login Form Password Input Field |
| `AUTH-04` | Auth Login | Sign In as {Role} | Button | `login/page.tsx:157` | `handleSubmit(e)` | Login Form Submit Primary Button |
| `AUTH-05` | Auth Login | Instant Demo Sign In | Button | `login/page.tsx:176` | `handleDemoLogin(role)` | Login Form Demo Secondary Button |
| `AUTH-06` | Auth Login | Create an account | Link | `login/page.tsx:208` | `href={...signup...}` | Login Form Bottom Link |

---

## 9. Display Issues & Anomalies Logged for CSS/Markup Remediation

The following presentational and rendering defects were identified in current source code and will be resolved strictly via CSS/markup layout:

1. **Truncated "Omitted detail" line (`SourceQuizWidget.tsx:126`):**  
   - Current: `{quiz.omittedDetail.slice(0, 70)}...` in a fixed-width box cuts off words.  
   - Remediation: Remove arbitrary string slicing in presentational markup, apply `white-space: normal`, `break-words`, and permit natural multi-line card wrapping without ellipsis.
2. **Disabled-looking buttons:**  
   - Elements like "Open Study Notebook & Quests", "Update Policy to Mitigate", "Claim Focus Study Block", and "Create New Policy" suffer from washed-out colors or 2.1:1 low-contrast backgrounds that look inactive.  
   - Remediation: Style them with the new tactile button recipe (`bg-primary`, `border-b-4`, high-contrast text meeting WCAG AA 5.0:1).
3. **Header badge chips wrapping onto multiple lines:**  
   - The "AI Study Notebook & Focus Game" badge wraps or creates awkward vertical expansion at intermediate widths.  
   - Remediation: Hide secondary tagline on mobile/tablet screens (`hidden lg:inline-block`), and keep single-line display on desktop without layout jumps.
4. **Washed-out text in empty states & headings:**  
   - Muted gray text (`text-stone-400` / `text-stone-500`) used on light backgrounds fails the 4.5:1 WCAG AA contrast threshold.  
   - Remediation: Replace with semantic neutral token `#4B5563` (7.6:1) or `#1F2937` (14.7:1).
5. **Data issues noted for reporting in `ISSUES.md` (no logic changes made):**  
   - "Next Level: 1000000 XP" in `StudyGamificationHUD.tsx` vs "Next level: 800 XP" in `LearningJourneyCard.tsx`.  
   - All locked path nodes statically display "65% accuracy" in the mock journey payload.  
   - Biology & Physics subject check topics appearing when reviewing a mathematics topic.  
   - These data bugs are noted in `ISSUES.md` without changing backend data or API logic.

---

## 10. Phase 0 Verification Sign-Off

- [x] Read-only audit complete: No source files altered.
- [x] Component tree, state locations, and data contracts verified.
- [x] All 70+ interactive elements cataloged with source lines and target views.
- [x] Tailwind v4 and font loading architectures confirmed.
- [x] Ready to produce `DESIGN-PLAN.md` and await user review.
