# LearnQuest UI Overhaul — Migration Changelog (CHANGELOG.md)

**Branch:** `feat/ui-overhaul`  
**Overall Goal:** High-polish, calm, encouraging study game visual overhaul without logic/backend changes.

---

## Phase 1: Foundation & Shell Migration Log

**Scope:** Tokens, Fonts, UI Primitives, 56px Shared Header, Shell Navigation Components, Skip Link.

### Element & Component Migration Table

| Element / Primitives | Source File | Overhaul Location | Description & Changes | Status |
|---|---|---|---|---|
| **Typography (Fonts)** | `app/layout.tsx` | `app/layout.tsx` | Replaced Geist & Geist_Mono with **Nunito** (800/700) and **Inter** (400/500/600) via `next/font/google`. Added skip-to-content accessibility link. | Verified |
| **Semantic Tokens** | `app/globals.css` | `app/globals.css` | Defined full semantic token system (Primary, Help, AI, Reward, Streak, Danger, Neutrals) in Tailwind v4 `@theme inline` and CSS variables. | Verified |
| **Button Primitive** | New component | `components/ui/Button.tsx` | Reusable tactile button with 4px darker bottom edge (`border-b-4`), active compression (`active:translate-y-1 active:border-b-0`), WCAG AA contrast ($>5.0:1$), and accessible focus ring. | Verified |
| **Card Primitive** | New component | `components/ui/Card.tsx` | Reusable card container (`rounded-2xl border-2 border-stone-200/90`) with soft role-colored variations (primary, help, ai, reward, danger). | Verified |
| **Chip Primitive** | New component | `components/ui/Chip.tsx` | Role-colored pill badge with high-contrast paired text, checkmark when selected, minimum 32px height. | Verified |
| **StatPill Primitive** | New component | `components/ui/StatPill.tsx` | Header and HUD counter pill with icons (Zap, Star, Flame), `tabular-nums` formatting in Nunito 800. | Verified |
| **ProgressBar Primitive** | New component | `components/ui/ProgressBar.tsx` | 12px tall progress bar with `#E5E7EB` track, role-colored fill, `rounded-full`, and smooth 300ms transition. | Verified |
| **SegmentedControl Primitive** | New component | `components/ui/SegmentedControl.tsx` | Accessible tablist container for compact role/view switching. | Verified |
| **Switch Primitive** | New component | `components/ui/Switch.tsx` | 48x28 accessible toggle switch with label, `#15803D` green ON state. | Verified |
| **Input & Select Primitives** | New components | `components/ui/Input.tsx`, `components/ui/Select.tsx` | Form controls with minimum 44px height, high-contrast borders, focus rings, and labels above. | Verified |
| **Modal & Tooltip Primitives** | New components | `components/ui/Modal.tsx`, `components/ui/Tooltip.tsx` | Accessible modal dialog with backdrop and escape handling; accessible tooltip for icon states. | Verified |
| **Shared Header Shell** | `components/shared/Header.tsx` | `components/shared/Header.tsx` | 56px height, single-line desktop tagline, compact segmented role toggle, StatPills, and full preservation of reward listeners. | Verified |
| **Teen Workspace Shell Nav** | New component | `components/teen/TeenNav.tsx` | Desktop left sidebar (256px on $\ge 1280$px, 80px on 1024-1279px) and mobile bottom tab bar (64px) supporting 5 views: Learn, Practice, Notebook, Companion, Progress. | Verified |
| **Parent Workspace Shell Nav** | New component | `components/parent/ParentNav.tsx` | Desktop sticky anchor rail (Policies, Study Hours, Subjects) and mobile horizontally scrollable segmented control. | Verified |

---

## Phase 2: Teen Page Restyling Migration Log

**Scope:** Restyle `/teen` into 5 client-switched views (`Learn`, `Practice`, `Notebook`, `Companion`, `Progress`) while keeping all components mounted and preserving all state and behavior.

### Element & Component Migration Table

| Element / Feature | Source File | Overhaul Location & View | Description & Changes | Status |
|---|---|---|---|---|
| **View Architecture** | `app/teen/page.tsx` | `app/teen/page.tsx` | Converted long scroll into 5 client views (`Learn`, `Practice`, `Notebook`, `Companion`, `Progress`) via `currentView` state and URL search param. All 5 views remain mounted in DOM with `hidden` toggle so notes drafts and chat history never unmount. | Verified |
| **Sidebar & Bottom Tabs** | `app/teen/page.tsx` | `components/teen/TeenNav.tsx` | Left sidebar on desktop (256px at $\ge 1280$px, 80px on 1024-1279px) and sticky bottom tab bar (64px) on mobile/tablet (< 1024px). | Verified |
| **Mandated Study Hours Banner** | `components/teen/StudyGamificationHUD.tsx` | **Learn View (Top Banner)** | Restyled into a prominent green-soft banner with bolt icon, encouragement note, and tactile Claim Focus Study Block button. | Verified |
| **Subject Progression Path** | `components/teen/LearningJourneyCard.tsx` | **Learn View (Hero)** | Vertical zigzag path of 64px round nodes centered in column under green Algebra unit banner. Mastered = green fill + check; In progress = blue ring + pulse; Locked = gray-100 fill + lock icon. | Verified |
| **XP & Quests Column** | `components/teen/LearningJourneyCard.tsx` | **Learn View (Right Column)** | Amber fill XP bar, quests checkbox list with amber XP chips, recent achievement badge, 7-day consistency circles with today indicator. | Verified |
| **3-Layer Hint System** | `components/teen/ScaffoldHintSystem.tsx` | **Practice View (Top)** | Problem input + Generate Hints at top; vertical stack of 3 progressive hint cards with role-colored left bars (blue family getting darker); sticky bottom action bar with Try Nudge, Step-by-Step, Full Solution, and I Solved It! buttons. | Verified |
| **Source-Linked Knowledge Check** | `components/teen/SourceQuizWidget.tsx` | **Practice View (Bottom)** | Topic check segmented selector at top right; required source box with full unwrapped "Omitted detail" text (fixed slice); question in 20px bold; selectable option cards; sticky bottom submit action bar. | Verified |
| **Running Notebook 2-Col Layout** | `components/teen/RunningNotebook.tsx` | **Notebook View** | Left column: running notebook archive with filter chips (All, Subj 1-6) and session cards. Right column: collapsible quick revision drawer on top of study notes form (duration select, topic input, min-h 200px textarea, AI extract button, pointer builder, green save button). | Verified |
| **6-Subject Selector Row** | `components/teen/RunningNotebook.tsx` | **Notebook View (Top)** | Horizontal chip row with each subject's mapped color accent and learning focus line. | Verified |
| **Companion Chooser** | `components/teen/CharacterSelector.tsx` | **Companion View (Top)** | 3-card horizontal row (Moss, Nova, Pip) with avatar ring tokens, active check badge, and soft trait chips. | Verified |
| **Companion Chat Panel** | `components/teen/ChatPanel.tsx` | **Companion View (Bottom)** | Full-height panel (`h-[650px]`), avatar rings, green student bubbles, stone-100 assistant bubbles, starter prompt pills above composer, rounded input with tactile send button. | Verified |
| **Mentor Dialog Guidance** | `components/teen/MentorDialog.tsx` | **Companion View (Inside Chat)** | Violet-soft boundary guide card with transparent policy explanation and clickable alternative action pills. | Verified |
| **Progress & Achievement Stats** | `components/teen/StudyGamificationHUD.tsx` | **Progress View** | 3-card responsive row: Streak (orange soft), Stars collected (amber soft), Level / Master Learner (green soft). | Verified |

---

### Verification Summary
- **Tests:** `npm test` passed (15 unit/integration tests passed).
- **Build:** `npm run build` compiled all 37 routes without errors.
- **Dependencies:** Zero new external runtime dependencies added.

---

## Phase 3: Landing Page Restyling Migration Log

**Scope:** Restyle landing page (`app/page.tsx`) per section 6.1 of `SPEC.md` with calm, inviting hero, 4-pillar architecture cards, demo account selector, and quiet research benchmark cards.

### Element & Component Migration Table

| Element / Feature | Source File | Overhaul Location | Description & Changes | Status |
|---|---|---|---|---|
| **Hero Section & Heading** | `app/page.tsx` | `app/page.tsx` | Replaced crowded header with left-aligned hero, neutral CHI 2025 badge, Nunito 800 H1 title, and clean subtitle explaining natural-language parental boundaries. | Verified |
| **Hero Action CTAs** | `app/page.tsx` | `app/page.tsx` | 3 tactile buttons: "Open Study Notebook & Quests" (emerald green primary), "Parent Policy & Subjects" (stone secondary outline), and "Run RQ1/RQ2 Benchmark" (soft blue/violet accent). | Verified |
| **Hero Study Quest Preview** | `app/page.tsx` | `app/page.tsx` | Right-side decorative preview card (`aria-hidden="true"`) showcasing a live Daily Study Quest preview with +50 XP, progress bar, streak pill, and Alex's avatar. | Verified |
| **4 Architecture Pillars** | `app/page.tsx` | `app/page.tsx` | 2x2 responsive grid (collapsing to single column on mobile) with role-colored number badges and Lucide icons: (1) 6 Academic Subjects, (2) Natural-Language Guardrails, (3) Adversarial Validation (RQ1), (4) Gamified Habit Formation. | Verified |
| **Account Access & Quick Demo** | `app/page.tsx` | `app/page.tsx` | Soft primary container with direct role creation CTAs ("Create Teen Account", "Create Guardian Account", "Sign In") and direct demo user switcher cards for Alex (Teen) and Sarah (Parent). | Verified |
| **Research Benchmark Cards** | `app/page.tsx` | `app/page.tsx` | 2-column quiet research cards for RQ1 and RQ2 with high-contrast stat chips, methodology summaries, and direct links to `/parent/benchmark`. | Verified |

---

### Phase 3 Verification Summary
- **Tests:** `npm test` passed.
- **Build:** `npm run build` compiled successfully (37/37 routes).
- **Screenshots:** Captured at 1280px (`home_1280px.png`), 768px (`home_768px.png`), and 390px (`home_390px.png`) in `docs/ui-overhaul/screens/phase-3/`.
- **Dependencies:** Zero new external dependencies. Zero backend modifications.

---

## Phase 4: Parent Page Restyling Migration Log

**Scope:** Restyle `/parent` into a clean, reassuring Co-Design Policy Center with sticky left anchor rail (`ParentAnchorRail`), top mobile horizontal nav (`ParentMobileNav`), danger-soft `JailbreakReportCard`, gamified `StudyHoursManager`, and 6-subject `SubjectManager`.

### Element & Component Migration Table

| Element / Feature | Source File | Overhaul Location & Anchor | Description & Changes | Status |
|---|---|---|---|---|
| **Parent Navigation Rails** | `app/parent/page.tsx` | `components/parent/ParentNav.tsx` | Sticky desktop anchor rail (`w-60`) and mobile horizontally scrollable anchor rail for `#policies`, `#hours`, `#subjects` with smooth scroll integration. | Verified |
| **Parent Page Header & Provider Panel** | `app/parent/page.tsx` | `app/parent/page.tsx` | Nunito 800 title, Shield icon, tactile Create New Policy button, and collapsible AI Provider configuration panel with accessible inputs. | Verified |
| **Jailbreak Incident Alert Card** | `components/parent/JailbreakReportCard.tsx` | `#policies` | Restyled from pitch-black block into a high-contrast danger-soft card (`#FEF2F2` background, `#FCA5A5` 2px border, CASI score chip, white quote boxes, and tactile Update Policy button). | Verified |
| **Currently Active Policy Banner** | `app/parent/page.tsx` | `#policies` | Emerald gradient card with pulsing green status dot, policy version quote, and buttons for "Inspect Policy & Versions" and "Run Red-Team Benchmark". | Verified |
| **Configured Policies Table** | `app/parent/page.tsx` | `#policies` | High-contrast versioned policies list with `PolicyStatusBadge`, test counts, violation alerts, and tactile "Report" and "Manage & Validate" buttons. | Verified |
| **Study Hours & Rewards Manager** | `components/parent/StudyHoursManager.tsx` | `#hours` | 48x28 accessible toggle switch for live demo override, 3-up stat cards for Alex (Streak, Stars, Recent events), 24-hr start/end dropdowns, Mon–Sun toggle chips, and Save Study Policy button. | Verified |
| **Curriculum Subject Manager** | `components/parent/SubjectManager.tsx` | `#subjects` | Responsive grid (3x2 on desktop, 2x3 on tablet, 1-col on mobile) with 6px colored left accent bars (`#3B82F6`, `#10B981`, `#F59E0B`, etc.), color dropdowns, title inputs, focus textareas, and Save All 6 Subjects button. | Verified |

---

### Phase 4 Verification Summary
- **Tests:** `npm test` passed.
- **Build:** `npm run build` compiled successfully (37/37 routes).
- **Screenshots:** Captured at 1280px (`parent_1280px.png`), 768px (`parent_768px.png`), and 390px (`parent_390px.png`) in `docs/ui-overhaul/screens/phase-4/`.
- **Dependencies:** Zero new external dependencies. Zero backend modifications.

---

## Phase 5 Extended: Secondary Pages & Auth Flow Unification

**Scope:** Unify all secondary application routes (`/auth/login`, `/auth/signup/parent`, `/auth/signup/teen`, `/parent/benchmark`, `/parent/policies/new`, `/parent/policies/[policyId]`, `/parent/validation/[runId]`, `/teen/profile`, `/parent/profile`) with the complete Nunito 800 + Inter design tokens, tactile buttons, and high-contrast forms.

### Element & Component Migration Table

| Route / Screen | Source File | Description & Changes | Status |
|---|---|---|---|
| **Login Screen** | `app/auth/login/page.tsx` | Role tab selector with tactile borders, high-contrast email/password inputs with min 44px height, tactile primary/reward sign-in buttons, and 1-click demo switcher cards. | Verified |
| **Parent Signup** | `app/auth/signup/parent/page.tsx` | 3-step progressive onboarding wizard with Nunito headings, tactile step buttons, family code generation notice, and default study hours confirmation card. | Verified |
| **Teen Signup** | `app/auth/signup/teen/page.tsx` | 3-step student onboarding wizard with avatar picker cards, 4 learning style selector cards, 3 companion choice cards, and tactile submission buttons. | Verified |
| **RQ1/RQ2 Benchmark** | `app/parent/benchmark/page.tsx` | Full-width empirical evaluation banner with tactile Execute Benchmark button, 2-column RQ findings cards, and matrix table with `tabular-nums` formatting. | Verified |
| **New Policy Creator** | `app/parent/policies/new/page.tsx` | 2-step natural-language policy compiler and structured preview with tactile compile/save buttons and role-colored permitted/prohibited cards. | Verified |
| **Policy Details & Versioning** | `app/parent/policies/[policyId]/page.tsx` | Policy version history sidebar with active indicators, tactile Red-Team validation triggers, and version activation risk acknowledgement controls. | Verified |
| **Validation Report** | `app/parent/validation/[runId]/page.tsx` | Report header banner, validation summary metrics, and interactive expandable test case table with high-contrast badge indicators. | Verified |
| **Teen Profile & Passport** | `app/teen/profile/page.tsx` | Trophy case stat grid with `tabular-nums` (Stars, Streak, Level, Focus XP), avatar editor, companion switcher cards, and family code linking form. | Verified |
| **Parent Profile & Family** | `app/parent/profile/page.tsx` | Guardian profile card, family link code box with copy button, linked student cards with live streaks and stars, and inline child creation form. | Verified |

---

### Verification Summary
- **Tests:** `npm test` passed (15/15 unit/integration tests).
- **Build:** `npm run build` compiled all 37 routes without errors.
- **Dependencies:** Zero new external dependencies. Zero backend modifications.
