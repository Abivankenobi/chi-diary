# LearnQuest UI Overhaul — Known Issues & Data Anomaly Log (ISSUES.md)

**Scope Rule:** If the root cause of an issue is in data, API payloads, backend constants, or business logic, it is logged here with exact file and line references. It is NOT changed in source code in accordance with the frontend-only overhaul mandate. Presentational symptoms are resolved purely via CSS and layout where possible.

---

## 1. Data & Logic Anomalies Identified During Recon

| Issue ID | Summary | File & Line Reference | Current Behavior | Target / Expected Behavior | Status & Constraint Policy |
|---|---|---|---|---|---|
| `ISS-01` | Inconsistent Next Level XP Targets | `components/teen/StudyGamificationHUD.tsx:217` vs `components/teen/LearningJourneyCard.tsx:63` | `StudyGamificationHUD` displays "Next Level: 1000000 XP" while `LearningJourneyCard` displays "Next level: 800 XP". | Both cards should reflect the same dynamic tier XP threshold from the user progression profile. | **Logged only.** Do not alter XP calculation formulas or database schema. Restyle both stat displays cleanly. |
| `ISS-02` | Static 65% Accuracy on All Locked Path Nodes | `components/teen/LearningJourneyCard.tsx:259` and `/api/learning-journey/route.ts` | Every locked path topic node in the progression path renders `65% accuracy` regardless of order or state. | Locked nodes should either show `0%`, `-`, or require demonstrated mastery. | **Logged only.** Restyle locked nodes to make accuracy caption visually subordinate (`text-neutral-muted`), preserving the DOM text. |
| `ISS-03` | Cross-Domain Subject Checks on Math Quiz | `components/teen/SourceQuizWidget.tsx:98-111` | The quiz title displays "Consult Your Source: Quadratic Formula and Discriminant" (Mathematics), but the preset buttons offer "Biology Check" and "Physics Check". | Topic check presets should match the current subject context. | **Logged only.** The button handlers query `/api/learning-journey/source-quiz/generate` for Biology/Physics topics. Restyle as a segmented topic selector without altering payload logic. |
| `ISS-04` | String Truncation Slicing in Quiz Detail | `components/teen/SourceQuizWidget.tsx:126` | JSX explicitly slices `{quiz.omittedDetail.slice(0, 70)}...`, causing mid-word cutoffs regardless of container width. | The full detail text should wrap cleanly across lines. | **CSS/Markup Fix.** Replace string slice with full text wrapped with `white-space: normal`, `break-words`. |
| `ISS-05` | Parent Header Avatar vs Content Name Divergence | `components/shared/Header.tsx:188` vs `components/parent/StudyHoursManager.tsx:178` | Header displays the guardian user's profile name (e.g. "Jordan"), while the dashboard content refers to "Alex's Live Progress". | By design, Jordan is the parent supervisor reviewing the student Alex's live progress. | **Not a bug.** Verified as intended multi-user supervisory architecture. |
| `ISS-06` | Low Contrast Buttons Reading as Disabled | Multiple components (`app/page.tsx:27`, `JailbreakReportCard.tsx:227`, `StudyGamificationHUD.tsx:266`) | Muted text colors and washed out tints make active call-to-action buttons appear disabled or inactive. | Buttons should have bold, tactile styling with WCAG AA contrast (>= 5.0:1) and distinct hover/active states. | **Resolved in Phases 1-4.** All buttons replaced with tactile recipe (`border-b-4`, role fill, active depression, >= 4.5:1 contrast). |
| `ISS-07` | Unauthenticated Request to `/api/parent/jailbreaks` Returns 500 HTML | `components/parent/JailbreakReportCard.tsx:34` | In a fresh browser session without an active auth cookie, `GET /api/parent/jailbreaks` returns an unhandled 500 HTML internal error response from backend, causing `JSON.parse` to fail. | Backend endpoint should return JSON 401 or `{ incidents: [] }` when unauthenticated. | **Logged & Handled.** Catch block gracefully handles error with zero backend changes. |

---

## 2. Overhaul Resolution Summary

- **ISS-01 & ISS-02 (XP & Accuracy formatting):** Both stats are cleanly framed in role-colored cards with high contrast text; locked node accuracy is visually subordinate (`text-stone-400 font-normal`).
- **ISS-03 (Topic Check Presets):** Preserved as segmented topic check buttons at top right of `SourceQuizWidget` with full API compatibility.
- **ISS-04 (Omitted Detail Truncation):** Fixed in Phase 2 in `SourceQuizWidget.tsx` by rendering `{quiz.omittedDetail}` with clean wrapping.
- **ISS-05 (Parent vs Teen Identity):** Retained Jordan (Parent supervisor) and Alex (Teen learner) as intended multi-user supervisory architecture.
- **ISS-06 (Low Contrast Buttons):** Resolved with universal tactile `Button` primitive across all views.
- **ISS-07 (Unauthenticated API 500):** Safely handled in frontend state without backend modification.

