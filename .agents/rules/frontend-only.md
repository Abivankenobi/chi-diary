# Standing rule: LearnQuest frontend-only visual overhaul

Save this file as `.agents/rules/frontend-only.md` in the LearnQuest repo root (Antigravity loads workspace rules from `.agents/rules/`, and also from `AGENTS.md` or `GEMINI.md`). Keep it short: rules are loaded on every prompt.

---

## Scope
- You are restyling the frontend only. Changes are limited to look, layout, alignment, position, spacing, colors, typography, icons, and motion.
- Allowed paths: the Next.js frontend source (app, src, components, styles, public), Tailwind/PostCSS config, UI-only entries in package.json, and `docs/ui-overhaul/**`.
- Forbidden paths: `backend/**`, `scripts/**`, `alembic/**`, `docker-compose*`, `.env*`, database files, and the Next.js `rewrites` for `/api/*`.
- Never change: API endpoints, request or response shapes, fetch or mutation logic, hooks and effects that load or save data, state management, validation, auth or role logic, reward, hint, policy, or red-team logic, or data models.

## Preserve everything
- No feature, control, field, toggle, link, or piece of information may be removed or made unreachable. Moving, regrouping, resizing and restyling is the job. Anything moved behind a tab must stay discoverable and mounted so its state is not lost.
- Keep all text content unless a task explicitly says otherwise. Keep `id`, `name`, `data-testid`, `aria-*`, form field names, and DOM text that tests assert on.
- Render each existing component once. Never duplicate a component to show it in two places; use CSS grid areas or `order` for responsive placement.
- If a layout change would require touching logic, stop, keep the structure, restyle in place, and record it in `docs/ui-overhaul/ISSUES.md`.

## Process
- Work on branch `feat/ui-overhaul`. Commit once per phase. Never force-push, merge, or run destructive commands.
- Before editing, write a plan and wait for approval at the end of Phase 0.
- After every phase run lint (if present), `npm test`, and `npm run build`, and check the pages in the built-in browser at widths 390, 768 and 1280. Save screenshots to `docs/ui-overhaul/screens/`.
- Final check: `git diff --name-only <base-branch>...HEAD` must list nothing under `backend/` or `scripts/`.

## Quality floor
- WCAG AA contrast (4.5:1 for text). No light-gray text on white. Visible keyboard focus. Touch targets of at least 44px. Respect `prefers-reduced-motion`. Responsive from 360px to 1440px and wider.
- Do not copy proprietary assets (Duolingo, Khan Academy, Brilliant logos, mascots, fonts, art). Do not copy code from GPL or AGPL projects (for example Habitica, Canvas LMS, Kana Dojo). MIT code may be adapted with attribution in `NOTICE`.
