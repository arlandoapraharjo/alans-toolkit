# Overclocked To-Do — All-in-One Agent Prompt

Paste everything below the line into opencode (or save as `AGENTS.md` and tell the agent: "Execute OPENCODE-ALL-IN-ONE.md phase by phase").

---

## ROLE AND CONTEXT

You are improving **Overclocked To-Do**: React 19, Vite 6, Tailwind v4, Motion 12, TypeScript strict, local-first, no backend.

Before changing anything, read `docs/PRD.md`, `docs/DESIGN-SYSTEM.md`, `docs/REFACTOR-PLAN.md`, and skim `src/` so you know the current state.

## GLOBAL RULES

- Use the design tokens in `src/index.css` (bg, surface, border, fg, muted, subtle, accent...). Never hardcode colors.
- Keep the quiet aesthetic: one accent color, no gradients, no glass. Motion only when it carries meaning; respect `prefers-reduced-motion`.
- Prefer small, dependency-light components. Ask before adding any dependency above ~10 KB gzipped.
- The **21st.dev MCP** is available. Use it for component inspiration or generation, then ADAPT the result to our tokens and conventions. Do not paste shadcn/Radix scaffolding or new CSS variables wholesale.
- After every step run `npm run build` (plus lint and tests once they exist). Fix errors before moving on.
- Run `TZ=America/New_York npm test` when touching date/time formatting so negative-offset timezones are covered.
- Never return a value mutated inside a React `setState` updater; validate against a ref or current state before calling `setState`.
- Keep one `todayISO()` / `useToday()` source of truth for the active local calendar day.
- One logical change per commit, conventional commit messages (`fix:`, `feat:`, `test:`, `chore:`).
- Work through the phases **in order**. At the end of each phase, stop and print a short report: what changed, what you verified, anything you deliberately skipped. Then continue to the next phase unless something is blocked.
- Do not change behavior outside the listed items. If you find another bug, list it in the report instead of fixing it silently.

---

## PHASE 1 — Fix verified bugs (one commit each)

1. **Claude provider header.** In `src/services/aiParser.ts` `parseWithClaude`, the header `'dangerously-allow-browser'` is wrong. Use `'anthropic-dangerous-direct-browser-access': 'true'`. Update `DEFAULT_MODELS.claude` (and the placeholder in `SettingsDialog`) to a current Claude Haiku model. Check Anthropic's docs for the exact current model ID instead of guessing. Sanity-check the Gemini and OpenAI defaults the same way.
2. **Visible AI failures.** `parseTasksFromText` currently swallows provider errors and silently falls back to heuristics. Change it to return `{ tasks, source: 'ai' | 'local', warning?: string }`. In `Composer`, show a dismissible notice such as "AI request failed (401). Used offline parser instead." Never include key material in messages (keep `maskSensitiveInfo`).
3. **Heuristic splitter.** `parseWithLocalHeuristics` splits on every `-` and `*`, which breaks words like "follow-up". Split only on newlines, bullet markers at the start of a line (`-`, `*`, `•`, `1.`), semicolons, and sentence boundaries.
4. **Over-aggressive sanitizer.** `sanitizeString` removes `data:` anywhere, corrupting titles like "metadata: x". Remove the `data:` and `javascript:` stripping (React already escapes output). Keep control-character and bidi stripping, and keep tag stripping only for AI output.
5. **Persistence safety.** In `useTodos`, flush pending writes on `pagehide` and `visibilitychange` (hidden). Listen to the `storage` event so changes from another tab are merged or reloaded instead of overwritten.
6. **Repo hygiene.**
   - Remove the unused `canvas-confetti` and `@types/canvas-confetti` dependencies.
   - Add a `LICENSE` file (MIT, matching the README).
   - Rename `package.json` `name` to `overclocked-todo`.
   - Remove `ws: wss:` from the production CSP `connect-src` (keep it for dev only, e.g. via a small Vite plugin that injects the CSP meta tag).
   - In the README, describe the XOR key storage honestly as obfuscation, not encryption.

## PHASE 2 — Tests and tooling

- Add Vitest + `@testing-library/react` (jsdom). Scripts: `test`, `test:watch`.
- Add ESLint flat config with `typescript-eslint`, `react-hooks`, `jsx-a11y`. Fix what it reports; do not disable rules just to pass.
- Add a Prettier config matching the current code style.
- Add a GitHub Actions workflow: install, lint, `tsc`, test, build on push and PR.
- Write tests for:
  - `lib/duration.ts`
  - `lib/tasks.ts` (`normalizeTodo`)
  - `lib/nav.ts` (`viewTodos`, `countViews`, including the today boundary)
  - `lib/backup.ts` (`parseBackup` rejects bad input)
  - `aiParser` sanitizers and `parseWithLocalHeuristics` (include the Phase 1 regressions: "follow-up", "metadata: x")
  - `useTodos` (add, delete + undo, clearCompleted + undo, reorder inside a filtered view, v1 → v2 migration, cross-tab sync)
- Report coverage for `src/lib` and `src/services`. Target 90%+ there.

## PHASE 3 — AI Brain Dump upgrade

1. Extend `ParsedTask` with optional `dueDate` (YYYY-MM-DD) and `notes`. Pass today's date and the user's locale in the system prompt so relative dates ("tomorrow", "besok", "next Friday") resolve correctly. Validate `dueDate` with the same regex as `normalizeTodo`.
2. Use structured output per provider instead of regex-cleaning JSON: Gemini `responseSchema`, OpenAI `response_format` json_schema (strict), Claude via a forced tool call. Keep the `<untrusted_user_input>` bounding and all sanitizers.
3. Add `AbortController` with a 20 s timeout, a Cancel button while extracting, and specific messages for 401 and 429.
4. Replace the plain title list with an **editable preview**: each row has a checkbox, an inline-editable title, and small chips for priority, category, due date, estimate. "Add N tasks" adds only checked rows. Use the 21st.dev MCP for inspiration on the preview list and loading state.
5. Make the local heuristic parser extract `dueDate` for simple cases (today, tomorrow, besok, lusa, weekday names).
6. Add tests for the new parsing and validation paths.

## PHASE 4 — UI/UX polish (separate commits per section A–E)

**A. Mobile and touch (highest priority)**
- Touch targets ≥ 44px at ≤ 640px (checkbox, delete, grip, nav items).
- Delete and reorder must work on touch: swipe-left-to-delete with undo (Motion drag on x) or a visible overflow menu. Show the grip on touch devices with long-press drag start.
- Hover-only actions must also appear on `:focus-within`.

**B. Replace native selects and date inputs** in `Composer` and `TaskDetail`
- Use the 21st.dev MCP for inspiration: a popover date picker with quick picks (Today, Tomorrow, Next week, No date), compact chip-style pickers for collection / priority / estimate, and a combobox for estimates that accepts free text ("1h 30m").
- Build them as small components in `src/components/ui/` with our tokens, using the native Popover API or a tiny custom popover. Fully keyboard accessible (arrows, Esc, focus return).

**C. Quick-add syntax in the Composer**
- Parse inline tokens as the user types and show them as removable chips: `tomorrow`, `besok`, `fri`, `30m`, `#work`, `!high`. Keep it a pure function in `lib/quickAdd.ts` with tests.

**D. Task list polish**
- Group by due date in Today / Upcoming / All (Overdue, Today, Tomorrow, This week, Later) with small sticky headers.
- Sort menu (manual, due date, priority, created). Disable drag reorder unless sort is manual.
- Keyboard reorder with Alt+ArrowUp/Down on the selected task.
- Smooth completion animation using layout animations. Optional subtle celebration only when the Today list reaches zero.
- Better empty states: an icon, one line, one action.

**E. Quality bar**
- Proper semantics for keyboard navigation (`role="listbox"`/`option` or list with `aria-selected`), `aria-live` for counts and toasts.
- Test at 320, 768, 1280 widths and 200% zoom. Run Lighthouse accessibility and report the score before and after.
- Self-host fonts with `@fontsource-variable/geist` and `@fontsource-variable/geist-mono`; remove the Google Fonts links and CSP entries.

## PHASE 5 — Plan only, do not implement

Write `docs/ROADMAP.md` and **stop for my approval**. For each item give the data model change, migration risk, and test plan:

- Custom collections (replace the fixed `Category` union; migrate existing data safely; keep the old key read-only).
- Subtasks (one level) with progress on the parent row.
- Recurring tasks (daily / weekly / weekdays) that spawn the next instance on completion.
- Storage move from localStorage to IndexedDB (idb-keyval or Dexie) with a versioned migration, keeping JSON export as a safety net.
- PWA: manifest, icons, service worker, installable offline use.

## DEFINITION OF DONE

- `npm run build`, lint, and tests all pass in CI.
- No hardcoded colors; no new unapproved dependencies.
- Every phase has a short report, and every fix has a test where practical.
- Final summary lists all commits, Lighthouse before/after, and anything skipped or found but not fixed.
