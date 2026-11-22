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

### Verification Summary
- **Tests:** `npm test` passed (15 unit/integration tests passed in node environment).
- **Build:** `npm run build` compiled all 37 routes without errors.
- **Dependencies:** Zero new external runtime dependencies added.
- **Screenshots:** Captured and saved to `docs/ui-overhaul/screens/phase-1/`:
  - `home_1280px.png` (Desktop 1280px - 56px header, Nunito headings, Inter body)
  - `home_768px.png` (Tablet 768px - Responsive header collapse)
  - `home_390px.png` (Mobile 390px - Compact mobile header)
  - `teen_1280px.png` (Teen page with sticky 56px header)
  - `parent_1280px.png` (Parent page with sticky 56px header)
