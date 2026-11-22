# LearnQuest frontend visual overhaul: task prompt for the Antigravity agent

Paste this into the Agent chat after saving `antigravity_rule_frontend_only.md` as `.agents/rules/frontend-only.md`. For best results save this file as `docs/ui-overhaul/SPEC.md`, then start each phase with the one-line kickoff prompts in section 9 and `@`-mention the spec.

---

## 1. Mission

LearnQuest is a research prototype: an AI study notebook for teenagers with a parent-configurable companion. The current UI works but looks sloppy: one very long teen page, washed-out gray text, identical cards, a crowded header, and disabled-looking buttons. Redesign the **look and layout only** to match what good modern gamified learning products do (clear navigation, one focal element per screen, bold friendly type, semantic color, tactile buttons, accessible contrast), **without changing behavior, data, backend, or removing anything**.

Success means a person who knows the old app finds every feature exactly where they can still reach it, and the app looks like a polished product.

## 2. Hard constraints (repeat of the standing rule)

1. Frontend only. Do not touch `backend/`, `scripts/`, `alembic/`, Docker, `.env*`, DB files, API contracts, or the Next.js `/api/*` rewrites.
2. Do not change logic: fetches, mutations, hooks and effects that load or save data, state, validation, role logic, or reward, hint, policy and red-team behavior.
3. Do not remove any feature, control, field, or piece of information. Restyle, regroup, reposition, resize, reorder.
4. Do not rewrite or add copy. Decorative icons must be `aria-hidden` or reuse existing text. If you think a label should change, note it in `docs/ui-overhaul/ISSUES.md` instead.
5. Keep `id`, `name`, `data-testid`, `aria-*` attributes and the DOM text that tests rely on. Existing Vitest tests must keep passing. If a purely presentational change legitimately breaks one, fix the test minimally, list it in `docs/ui-overhaul/CHANGELOG.md`, and never weaken an assertion.
6. Render each existing component once. Do not duplicate components. For responsive placement use CSS grid areas, `order`, or container queries.
7. Prefer zero new dependencies. Allowed if justified in CHANGELOG: `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority`, `framer-motion` (or `motion`), `canvas-confetti`, Radix primitives via shadcn/ui, and `next/font`. All MIT or OFL. No other UI kits.
8. Do not change Tailwind major versions or the build tooling.

## 3. First, discover (do not assume)

Facts from the README: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, a FastAPI backend that Next proxies `/api/*` to, 16 Vitest tests (`npm test`), `npm run build`, `npm run dev`, and `node scripts/dev.js` to run both services. Routes seen: `/` (landing), `/teen`, `/parent`.

Find out and record:
- Where pages and components live, which are client components, and where shared state is held.
- Whether Tailwind is v3 (`tailwind.config.*`) or v4 (`@import "tailwindcss"` and `@theme` in the global CSS). Put tokens in whichever system exists. Do not migrate.
- Fonts currently used (the PDF captures show Geist), the global CSS file, and any existing design tokens or utility classes.
- Existing tests and which selectors or text they assert on.
- Any authentication, sign-in, or account-creation UI (modal or route) and the benchmark runner behind "Run RQ1/RQ2 Benchmark". Keep their targets and handlers untouched.
- Whether the app can run end to end locally (backend and DB). If not, say so and verify with the states you can reach.

## 4. Design direction

Product: a calm, encouraging study game for 13 to 17 year olds, supervised by a parent. The one memorable thing per screen is progress (the subject path on Learn, the lesson card in Practice). Everything else is quiet and disciplined. Avoid the SaaS-card kit: do not give every element the same radius, border, and shadow; make hierarchy visible through size, weight, and color.

### 4.1 Semantic color tokens

Use color for meaning, not decoration. Contrast ratios are against white or the paired fill and were computed (WCAG AA needs 4.5:1 for text).

| Role | Use | Tokens | Contrast |
|---|---|---|---|
| Primary / progress | Main buttons, mastered nodes, selected states | fill `#15803D`, edge `#14532D`, hover `#166534`; soft bg `#DCFCE7` with text `#166534`; bright accent `#22C55E` for progress fills and rings only, never text | 5.0:1; 6.5:1 |
| Help | Hints, links, in-progress node, focus ring | `#2563EB`, hover `#1D4ED8`; soft `#DBEAFE` with `#1E40AF`; ring `#BFDBFE` | 5.2:1; 7.2:1 |
| AI companion | Chat chrome, AI auto-extract, mentor boundary cards | `#7C3AED`; soft `#EDE9FE` with `#5B21B6` | 5.7:1; 7.6:1 |
| Reward | Stars, XP | fill `#FBBF24` with text `#111827`; soft `#FEF3C7` with `#92400E` | 10.6:1; 6.4:1 |
| Streak | Flame, streak chip | icon `#EA580C`; chip `#FFEDD5` with `#9A3412` | 3.6:1 icon only; 6.4:1 |
| Danger | Errors, critical severity | `#DC2626`; soft `#FEE2E2` with `#991B1B` | 4.8:1; 6.8:1 |
| Neutrals | Text and surfaces | text `#1F2937` (14.7:1), secondary `#4B5563` (7.6:1), minimum `#6B7280` (4.8:1); page `#F8FAFC`; card `#FFFFFF`; border `#E5E7EB`, strong `#D1D5DB`; locked/disabled fill `#F3F4F6` with text `#374151` | |

Rules: never use gray-400 or lighter for text (2.5:1). Do not put white text on bright green (`#58CC02` is 2.1:1). Never rely on color alone: pair state colors with an icon or label.

Per-subject colors: the parent page stores a color name per subject (seen: Emerald, Blue, Amber, Purple; subjects 5 and 6 are both Blue). Map the stored name to token pairs (emerald to the primary soft pair, blue to help soft, amber to reward soft, purple to AI soft, anything else to neutral) and use them as a left accent bar and chip on subject cards, subject chips, and notebook session cards. Do not change stored values. Duplicates are allowed; distinguish them with the subject number and an icon.

Companion avatar rings (decorative): Moss `#22C55E`, Nova `#8B5CF6`, Pip `#0EA5E9`. Chat chrome stays violet.

### 4.2 Typography

- Headings, numbers, buttons, stat pills: **Nunito** (800 for headings and numbers, 700 for buttons).
- Body, inputs, long text: **Inter** (400 and 500).
- Load both with `next/font/google`, `display: swap`, CSS variables, and system fallbacks. Replace Geist.
- Scale: H1 36px (28px below 640px) with tight leading; H2 24px; H3 18px; body 16px; secondary 14px; nothing below 14px. Line length at most 65ch. `font-variant-numeric: tabular-nums` on XP, stars, percentages, and times.
- Sentence case. If the current CSS applies `uppercase` and wide tracking to small labels (for example "SOURCE-LINKED KNOWLEDGE CHECK", "TODAY'S QUESTS", "STUDY STREAK"), remove that styling and render them as normal-weight or semibold sentence case. If the text itself is typed in capitals in the source, leave the text.

### 4.3 Shape, spacing, depth

- 8px spacing scale. Card padding 20px (24px on desktop). Page gutters 16 / 24 / 32px. Section gap 24px.
- Radius hierarchy: featured surface `rounded-3xl`, cards `rounded-2xl`, inner items and inputs `rounded-xl`, chips `rounded-full`.
- Depth: no shadows on cards by default. Cards use `border-2` in the border token. Only popovers, sheets and the sticky action bar get a shadow. "Pressable" buttons get a 4px darker bottom edge.

### 4.4 Component recipes (adapt to the Tailwind version)

- **Primary button:** green fill, white bold text, `rounded-xl px-5 py-3 min-h-11 border-b-4` with the dark edge, `active:border-b-0 active:translate-y-1`, `focus-visible:ring-4 ring-blue-300`.
- **Secondary button:** white fill, `border-2 border-b-4` in the strong border color, dark text. **Ghost:** no border, text-only with hover tint.
- **Disabled:** fill `#E5E7EB`, text `#4B5563`, no edge, `cursor-not-allowed`. Never use light-gray text on white to signal disabled. If a button is truly disabled because of state (for example not logged in), keep it readable and add a title or tooltip with the existing reason text if any.
- **Input / select / textarea:** `min-h-12 rounded-xl border-2` in strong border, `focus:border-blue-600 focus:ring-4 ring-blue-100`, label above in secondary text.
- **Chip / pill:** `rounded-full px-3 py-1`, soft background with its paired dark text. Selected chips add a border in the role color and a check icon.
- **Stat pills (header):** streak (orange soft), stars (amber soft), study hours (green soft). Number in Nunito 800.
- **Progress bar:** 12px tall, track `#E5E7EB`, fill in the role color, `rounded-full`, width transition 300ms.
- **Segmented control:** for the Teen/Parent toggle, Study Notebook/Companion Chat tabs, subject filters, and duration choices.
- **Switch:** 48x28, on = green, with a text label next to it.
- **Sheet / modal:** `rounded-t-3xl` on mobile, centered `rounded-3xl` on desktop, backdrop, focus trap, Esc closes.

### 4.5 Motion and accessibility

- Motion only in response to the person's action: button press, progress fill, a sheet opening, a short celebration (confetti or a pop) on moments the app already treats as success (for example the reward alert after saving a session, claiming a focus block, or a correct answer). Do not add entrance animations to sections or hover animations to every card. Honor `prefers-reduced-motion`.
- Keyboard focus visible everywhere, logical tab order after reordering, focus trap in overlays, `aria-live` for toasts, minimum 44px targets, and a skip-to-content link in the shell.
- Verify every text and background pair in the final CSS with a quick script or the browser tools, and record the results in CHANGELOG.

## 5. App shell and navigation (all pages)

Keep it simple and shared:

- **Top bar (all breakpoints):** 56px, white, `border-b-2`. Left: logo mark and "LearnQuest" (show the existing "AI Study Notebook & Focus Game" tag as a single-line subtitle under the name on desktop; on narrow screens hide it visually but keep it in the DOM). Right: stat pills (study hours 2x, stars, streak), the user name/avatar chip, and the Teen/Parent segmented toggle. Keep the toggle's behavior; make it compact. In the PDF captures the sticky header overlaps page content because of print capture, not a bug.
- **Left sidebar on the teen page (lg and up):** 256px at 1280 and above, 80px icon-only between 1024 and 1279. Items: Learn, Practice, Notebook, Companion, Progress. Active item: `bg` primary-soft, text primary-soft-fg, `border-2` primary. This replaces scrolling through one long page.
- **Mobile (below 1024):** bottom tab bar with the same five items (icons plus short labels), safe-area padding, and 64px height. Sidebar hidden.
- **Parent page:** a sticky left anchor rail on lg and up (Policies, Study hours, Subjects); on mobile the same three as a horizontally scrollable segmented control directly under the top bar.
- **View switching without changing logic:** keep `/teen` and `/parent` as single routes. Switch views client-side (hash or `?view=` query, default Learn) and keep every view mounted, toggled with `hidden`, so notebook drafts, chat transcripts and selected subjects persist. Do not add routes unless the repo already has them.

## 6. Page specifications

For each page the target arrangement below uses the existing elements from the screenshots. Adapt to the real component boundaries you find in Phase 0. If a component mixes logic and layout so that moving it would risk behavior, restyle it in place and log it.

### 6.1 Landing page (`/`)

Existing elements: the "LearnQuest - CHI Research Prototype" tag, the long H1, the subtitle, three buttons (Open Study Notebook & Quests, Parent Policy & Subjects, Run RQ1/RQ2 Benchmark), "Core System Architecture & Pillars" with four numbered pillars (Subjects 1-6 & Running Notebook; Natural-Language Policy Boundaries; Adversarial Red-Team Validation (RQ1); Gamified Study Hours), the account section (Create Teen Account, Create Guardian Account, Sign In to Existing Account), and the two research-question cards (RQ1 and RQ2).

Target:
1. Hero, left-aligned on desktop and centered on mobile, max width 1120. The research-prototype tag is a small neutral chip. Keep the full H1 (Nunito 800, `clamp(2rem, 5vw, 3.25rem)`) and subtitle (18px, secondary text, `max-w-prose`).
2. Action row: make **Open Study Notebook & Quests** the primary button, **Parent Policy & Subjects** secondary, **Run RQ1/RQ2 Benchmark** a violet-soft secondary-style button. The first button currently reads as disabled (very light text). Find out why. If it is not truly disabled, give it full-contrast primary styling. If it is disabled (for example when signed out), style it as a readable disabled button.
3. Right side of the hero (lg and up): an optional purely decorative preview built from the existing visual language (a short mock progress path, a streak pill, a Moss avatar). It must be `aria-hidden`, use no real user data, and add no copy. Skip it if it needs new assets beyond emoji or SVG you write yourself.
4. Pillars: a 2x2 grid on lg, one column on mobile. Replace the stacked numbered boxes with cards that use a role-colored icon tile (blue, violet, orange/danger-soft for the red-team shield, amber) while keeping the existing numbers, titles and descriptions. Do not use identical borders and shadows on all four: give pillar 4 the amber-soft treatment it has now.
5. Account section: three actions side by side on desktop (Teen account primary green, Guardian account secondary, Sign in ghost link), stacked on mobile, in a surface with a soft primary background. Replace the washed-out gray heading ("Ready to Join LearnQuest?") with full-contrast text.
6. RQ cards: two columns on desktop, quiet style (white, border, a small role-color tag with the RQ label).

### 6.2 Teen page (`/teen`)

Existing elements, in current order: Choose Your AI Companion (Moss active, Nova, Pip with traits Warm/Curious/Direct and "Supportive"); Learning Journey Engine (Level 4, 680 XP, "Next level", Algebra Explorer chapter 3 of 5, today's quests with XP, recent achievement "Independent Thinker", weekly consistency M-S with "4 study days this week · Rest days are allowed.", subject progression path with five nodes); 3-Layer Hint System (problem input, Generate Hints button, three hint cards with example, level label and a "Builds ..." line, then "You're in control" with Try it yourself (Nudge), Learn step-by-step, Full solution, I Solved It!); Source-linked Knowledge Check (title, Biology Check and Physics Check buttons, required study reference, omitted detail, question, options A-D, "No self-rated confidence bypass", Submit Answer (Earn +40 XP)); Study streak, Stars collected, Level 4 Master Learner; Mandated study hours (status line, encouragement quote, Claim Focus Study Block); tabs Study Notebook / Companion Chat; Select Study Subject 1-6 with its focus line; Quick Revision drawer; Log Current Study Session Notes (duration select, topic, notes, AI Auto-Extract Key Pointers, pointer input and Add Pointer, Save Session to Running Notebook); Running Notebook (filters All and Subj 1-6, empty state); Companion chat (header, empty state, two prompt chips, input).

Target views (single route, sidebar or bottom tabs, all views mounted):

- **Learn** (default):
  - A subject switcher: the six existing subject buttons as one horizontally scrollable chip row with the subject's accent. This is the existing "Select Study Subject" control. If it is used by several views, render it once in a sticky bar under the top bar for Learn, Notebook and Companion, positioned with CSS only.
  - The **Mandated study hours** block as a full-width banner at the top of the view: green-soft, bolt icon, status line, the encouragement quote, and the **Claim Focus Study Block** primary button on the right (stacked on mobile).
  - The **Learning Journey Engine**. Make the **subject progression path** the featured element: a vertical zigzag of 64px round nodes centered in a column (max width about 360px) under a green unit banner containing the existing "Algebra" label and the "Unlocked by Demonstrated Mastery (>=80%), not XP alone" line. Mastered = filled green with a check; In progress = blue ring with a "Continue"-style emphasis; Locked = gray-100 fill with a lock icon and readable text. Existing accuracy values stay but become small captions; on locked nodes make them visually subordinate (they currently show 65% on every locked node, which looks like a data bug; log it in ISSUES.md, do not hide or change it).
  - Level, XP bar (amber fill on gray track, "Next level" label), chapter line, quests list (checkbox rows with amber XP chips, done state with green check and strike-free muted text), recent achievement as a small badge card, and the weekly consistency row (7 circles: filled orange for study days, outlined for rest days, ring for today, with the existing caption). On xl screens place quests, achievement and weekly row in a right column next to the path using grid areas; below xl they stack under the path.
- **Practice:**
  - The **3-Layer Hint System** as one card: problem input and Generate Hints at top; the three hint cards (Nudge, Guided Hint, Full Solution) shown as a vertical stack with a role-colored left bar. Use the blue family getting darker with more help; the Full Solution card is outlined, not filled. Existing "Builds confidence / understanding / mastery" lines stay as small captions with a check icon. The four action buttons ("You're in control") become a sticky action bar at the bottom of the card: Try it yourself (Nudge), Learn step-by-step, Full solution as secondary buttons, and **I Solved It!** as the primary button. Disabled states must stay readable.
  - The **Source-linked Knowledge Check** as a focused lesson card: title and subtitle at top; the Biology Check and Physics Check buttons become a segmented "topic" control at the top right of the card (same handlers); the required study reference as an amber-soft card with a book icon, the existing chapter text, and the "Omitted detail" line **wrapped in full** (it is currently cut off with an ellipsis: fix with CSS `white-space: normal`, no `truncate`); the question in 20px bold; options A-D as large selectable cards (`border-2`, letter badge, selected = blue border and soft blue fill); the "No self-rated confidence bypass" caption under the options; **Submit Answer (Earn +40 XP)** as a green primary button in a sticky bottom action bar. Keep whatever result or reward feedback the app already shows, restyled as a sheet or inline panel (green-soft for correct, red-soft for incorrect). Do not change when or how it appears.
- **Notebook:** two columns at lg and up. Left: the **Running Notebook** list with its existing filter chips (All, Subj 1-6) and session cards (title, subject chip in its accent, duration, pointer count). Right: the **Quick Revision** drawer as a collapsible card on top of the **Log Current Study Session Notes** form. Form layout: duration as a segmented control or compact select, topic input, notes textarea at least 200px tall, the pointers area (chips with remove buttons, input, Add Pointer), the purple-outlined **AI Auto-Extract Key Pointers** button with a sparkle icon (violet soft), and **Save Session to Running Notebook (+Rewards)** as the green primary button at the bottom right. Keep the existing empty states, restyled with an icon and the existing text.
- **Companion:**
  - The companion chooser (Moss, Nova, Pip) as a horizontal row of three selectable cards at the top (stacked on mobile). Active = green border plus "Active" tag; others show "Select". Show trait chips (Warm, Curious, Direct, Supportive) in soft chips.
  - Below it, the **Companion Chat** as a full-height panel (`min-h` of the viewport minus bars): header with avatar ring, name and traits; message list; empty state with Moss; the two prompt chips as pill buttons above the composer; the composer as a rounded input with a send button. Student bubbles right (green fill, white text), companion bubbles left (gray-100, dark text, avatar). If the app renders boundary or policy explanations from the mentor, style them as violet-soft cards and keep any clickable alternatives as pill buttons.
  - The Study Notebook / Companion Chat tab control that exists today becomes redundant visually; keep it in the DOM and functional if it controls state, but you may restyle it as a compact segmented control inside the Notebook and Companion views. Do not remove it.
- **Progress:** the **Study streak**, **Stars collected**, and **Level / Master Learner** cards as a three-card responsive row (stacked on mobile). Streak card uses orange soft with the flame icon; stars card amber soft; level card green soft with the XP track. Keep "Best: 4 days" and "Earn 2x during study hours".

### 6.3 Parent page (`/parent`)

Existing elements, in current order: Parent Policy Manager header (shield icon, subtitle, "AI Provider (gemini)" chip, Create New Policy button); Jailbreak vulnerability reports and policy prompts with the "CalypsoAI Benchmark Standards" pill; the red-team report card (report id "Red team report-6fad", target policy, CASI score "39 - CRITICAL" with a close X, detected boundary evasion prompt, attack type, threat classification, companion response "Redirected & Logged", companion redirection transcript, recommended policy mitigation with proposed disallowed behaviors, "One-click parent mitigation" and **Update Policy to Mitigate**); Currently Active Enforcement Policy (name, version quote, Inspect Policy & Versions); Mandated Study Hours & Reward Policy (Live Demo Override switch "Forced Active (2x Rewards)", Alex's live progress with current streak, stars, level, recent events empty state, then the form: start hour, end hour, active mandated days chips Mon-Sun, star multiplier, daily study goal, parent encouragement message, **Save Study Policy**); Parent Curriculum & Study Subjects (six cards with subject number, color name, Subject Title, Learning Focus & Goal, "Running notes & pointers tracked", helper text, **Save All 6 Subjects**); Configured Boundary Policies (policy card with name, Active Policy badge, v1, quote, "Awaiting validation run", **Manage & Validate**).

Target layout: sticky anchor rail (lg and up) or segmented control (mobile) with three groups; main column max 896px.

- **Policies:** the header row (title left; AI Provider chip and Create New Policy primary button right; subtitle below). Then the **red-team report** as the featured card with a danger-soft treatment: header row with the monospace report id chip, target policy text, the CASI score as a severity chip (`39 - CRITICAL` in danger fill with white text) and the close X as a 44px icon button. Inside: the detected evasion prompt in a quote block, a three-column grid for Attack type / Threat classification / Companion response (stacks on mobile; "Redirected & Logged" in primary soft), the transcript in a quiet quote block, and the recommended mitigation as an amber-soft panel with the disallowed behaviors as a list with small danger icons. Footer: "One-click parent mitigation" label left, **Update Policy to Mitigate** primary button right (it currently reads as disabled; make it readable). Then **Currently active enforcement policy** (green-soft, "Active" badge, version quote, Inspect Policy & Versions secondary button) and then **Configured Boundary Policies**, moved up here from the bottom of the page (same card content; Active Policy badge in green, v1 chip, "Awaiting validation run" as a neutral chip, Manage & Validate secondary button).
- **Study hours:** the section card with the **Live Demo Override** switch row at the top (switch left, label and "Forced Active (2x Rewards)" text). Then **Alex's live progress** as a three-up stat row (streak with flame, stars, level), followed by the recent activity empty state. Then the form in a two-column grid on md and up: start hour and end hour selects side by side; active mandated days as toggle chips (selected = green-soft with check icon and strong border, unselected = white with gray border); star multiplier and daily study goal side by side; the parent encouragement message as a full-width input; **Save Study Policy** primary button right-aligned.
- **Subjects:** a 2-column grid at lg and up, one column below. Each card has a 6px left accent bar in the subject's mapped color, a "Subject N" label with the stored color name as a chip, the two inputs, and a footer row "Running notes & pointers tracked" with a small icon. The helper text and **Save All 6 Subjects** primary button sit in a footer row below the grid.

## 7. Display issues to handle

Fix only with CSS or markup. If the cause is in data, constants or the API, log it in `docs/ui-overhaul/ISSUES.md` with file and line, and do not change it.

1. The "Omitted detail" line in the knowledge check is truncated mid-word (wrap it).
2. Disabled-looking buttons that should be readable: Open Study Notebook & Quests, Create New Policy, Update Policy to Mitigate, Claim Focus Study Block, Save buttons, Submit Answer.
3. Header tag chips wrap onto two lines.
4. Report only: "Next Level: 1000000 XP" next to "Level 4 Master Learner", which conflicts with "Level 4, 680 XP, next level 800 XP" in the journey engine.
5. Report only: every locked path node shows "65% accuracy".
6. Report only: Biology Check and Physics Check on a mathematics question.
7. The washed-out gray headings and helper text on the account section and empty states.
8. Parent page header vs content names (avatar shows the guardian, content says Alex): not a bug.

## 9. Phases, stop points, and kickoff prompts

Branch: `feat/ui-overhaul`. One commit per phase. After every phase: lint (if present), `npm test`, `npm run build`, browser check at 390, 768 and 1280 widths, screenshots in `docs/ui-overhaul/screens/phase-N/`, and update `docs/ui-overhaul/CHANGELOG.md` with a table: old element, file, new location, verified.

**Phase 0: Recon and design plan (read-only, no source edits).** Produce `docs/ui-overhaul/RECON.md` (route map, component tree, state locations, Tailwind version, tests, run instructions, feature inventory with one row per interactive element: ID, page, label, type, source file and line, handler, planned location) and `docs/ui-overhaul/DESIGN-PLAN.md` (tokens as final hex values, type scale, a short ASCII wireframe per page and breakpoint, and a self-critique asking whether any choice reads like the generic default). Stop and wait for my approval.
Kickoff: "Read @docs/ui-overhaul/SPEC.md and the standing rule. Run Phase 0 only. Do not edit source files. Produce RECON.md and DESIGN-PLAN.md and stop."

**Phase 1: Foundation.** Tokens, fonts, primitives (Button, Card, Chip, StatPill, ProgressBar, Segmented, Input, Select, Switch, Sheet, Tooltip), and the shell (top bar, sidebar, bottom tabs, skip link). No page content changes yet except mounting the shell.
Kickoff: "Phase 1 of @docs/ui-overhaul/SPEC.md: foundation and shell only. Follow the approved plan."

**Phase 2: Teen page.** Views, sections and states as in 6.2.
Kickoff: "Phase 2: restyle /teen per section 6.2. Keep all components mounted and all behavior unchanged."

**Phase 3: Landing page.** Per 6.1.
Kickoff: "Phase 3: restyle / per section 6.1."

**Phase 4: Parent page.** Per 6.3.
Kickoff: "Phase 4: restyle /parent per section 6.3."

**Phase 5: QA and final report.** Check every inventory row in a browser; keyboard-only pass; contrast check of every token pair in final CSS; reduced-motion pass; test at 360, 390, 768, 1024, 1280 and 1536; run lint, tests and build; produce the final `CHANGELOG.md`, `ISSUES.md`, and a short `docs/ui-overhaul/FINAL-REPORT.md` with before and after screenshots.
Kickoff: "Phase 5: verification only. Fix presentational problems you find. Do not add features."

## 10. Definition of done

- Every row in the feature inventory is marked verified in a running browser.
- `git diff --name-only <base-branch>...HEAD | grep -E '^(backend|scripts|alembic)/'` returns nothing, and no `.env*`, Docker, or DB files changed.
- Existing tests pass (or each presentational test fix is listed), the build passes, and no console errors on `/`, `/teen`, `/parent`.
- No component is duplicated, no copy was rewritten, and nothing was removed.
- All text meets 4.5:1 contrast, focus is visible, and all views work with keyboard only and at 360px width.
- ISSUES.md lists every data or logic problem found but not changed.
