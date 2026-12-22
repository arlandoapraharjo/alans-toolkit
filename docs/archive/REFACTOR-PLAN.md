# Refactor Plan — phased, shippable

Status: **archived (completed)** — all phases shipped; superseded by the current
[`README.md`](../../README.md), [`../DESIGN-SYSTEM.md`](../DESIGN-SYSTEM.md), and
[`../ROADMAP.md`](../ROADMAP.md). Kept for historical reference.

Each phase builds and runs on its own. No phase leaves the app in a half-restyled state for long:
Phase 1 ships the new shell with the existing task logic so the change is visible immediately.

---

## Baseline (already true in the repo)

- React 19 · Vite 6 · Tailwind v4 · Motion 12 · Lucide · zero tests · zero lint config.
- Clean git tree at `5c65e0b`.
- Dead/broken today: priority filter state with no UI · `General` missing from the filter bar ·
  deleting all tasks resurrects samples on reload · command palette advertises Enter but has no
  key handling · modals have no dialog role or focus trap · `user-scalable=no` blocks zoom ·
  `zinc-150` / `zinc-750` used but never defined (silently no-op) · `--card-bg`, `--input-bg`,
  `--bg-page`, `--text-secondary` defined but unused · two storage namespaces (`focusflow_*`,
  `oc_todo_*`) · 60fps WebGL background · confetti on every completion.

---

## Phase 0 — Baseline & safety (30 min)

1. Export current `localStorage` (`focusflow_todos_v1`, `focusflow_theme`, `focusflow_view_mode`)
   to a file so migration can be tested against real data.
2. Record current bundle size (`npm run build`, note `dist/assets/*.js` gzip).
3. Confirm the two decisions in the open questions below.

---

## Phase 1 — Shell & tokens

**Goal:** the app already feels like the new product.

| File | Action |
|---|---|
| `src/index.css` | Replace theme block with `@theme inline` tokens, dark/light vars, focus ring, reduced-motion, native `<dialog>` backdrop, 8px scrollbar. Delete unused `--bg-page`/`--card-bg`/`--input-bg`/`--text-secondary` and the `theme-transition` blanket rule. |
| `index.html` | Remove hardcoded `class="dark"` and `bg-zinc-950`; pre-paint theme script; remove `user-scalable=no`; trim Geist weights to 400/500/600; add `color-scheme` + `theme-color`. |
| `src/App.tsx` | Rewrite as shell: sidebar + main + top bar. Drop `viewMode`, `AnimatedPatternCloud`, footer, greeting header. Keep `CommandPalette` and `AISettingsModal` mounted for now. |
| `src/components/shell/Sidebar.tsx` | **new** — workspace name, search, smart lists, collections, footer. |
| `src/components/shell/TopBar.tsx` | **new** — breadcrumb, search, palette trigger, mobile menu toggle. |
| `src/components/shell/PageHeader.tsx` | **new** — title, count/meta, progress bar. |
| `src/lib/nav.ts` | **new** — view type + `getViewTodos(todos, view)` + counts, one source of truth for Inbox/Today/Upcoming/All/Completed and collections. |
| `src/components/Header.tsx`, `FilterBar.tsx`, `AnimatedPatternCloud.tsx` | **delete** once nothing imports them. |
| `src/components/WidgetGrid.tsx` | **delete** (view toggle is gone; reorder stays in the list). |

**Done when:** sidebar navigates and counts update, theme has no flash, `build` passes, no
WebGL/shader imports remain.

---

## Phase 2 — Data & navigation

| File | Action |
|---|---|
| `src/types/todo.ts` | Add `notes?`, `dueDate?`, `updatedAt?`. Keep `estimatedTime` as a string. |
| `src/lib/duration.ts` | **new** — `parseMinutes("1h 30m")`, `formatMinutes(90)`, `sumMinutes(todos)`. Moved out of `WidgetGrid.calculateRemainingTime`. |
| `src/hooks/useTodos.ts` | Split responsibilities: keep data + mutations here; move `filterStatus`/`selectedCategory`/`selectedPriority`/`searchQuery` out — navigation now lives in the shell. Remove the dead priority filter. Fix the empty-array bug (`Array.isArray(parsed)`). Add `undoDelete`, `restoreBatch`, `importTodos`. |
| `src/hooks/usePersistentTodos.ts` | **new** (or inline in `useTodos`) — v2 read → v1 migration → sample fallback; write `oc.tasks.v2`; keep `focusflow_todos_v1` untouched this release; wrap quota errors. |
| `src/hooks/useUIState.ts` | **new** — active view, selection id, search, sidebar open, persisted theme. Small `useState` wrapper, no reducer. |

**Done when:** old local data loads intact, Today/Upcoming work from `dueDate`, deleting everything
survives reload, priority filter is gone (not hidden).

---

## Phase 3 — Task surface

| File | Action |
|---|---|
| `src/components/task/Composer.tsx` | **new** — replaces `TaskInput.tsx`; one row + optional meta chips; paste-notes panel reuses `parseTasksFromText`. |
| `src/components/task/TaskRow.tsx` | **new** — replaces `TodoItem.tsx`; reorder grip, checkbox, title, meta, hover actions. |
| `src/components/task/TaskDetail.tsx` | **new** — inline expand: note textarea, due date, estimate, priority, collection, delete. |
| `src/components/task/TaskList.tsx` | **new** — grouped rows, `Reorder.Group`, selection, keyboard navigation, empty states. |
| `src/components/ui/Checkbox.tsx`, `Button.tsx`, `IconButton.tsx`, `Field.tsx`, `Kbd.tsx`, `EmptyState.tsx` | **new** — ~15 lines each, token-driven. |
| `src/components/TaskInput.tsx`, `TodoItem.tsx` | **delete** after the list is wired. |

Keep `parseTasksFromText` and all sanitization untouched. AI response → batch insert, preview
first, then "Add all" (today it inserts immediately and closes — that is the one behavior change
worth making).

**Done when:** capture → complete → note → delete/undo all work from the keyboard.

---

## Phase 4 — Dialogs, settings, backup

| File | Action |
|---|---|
| `src/components/ui/Dialog.tsx` | **new** — ~40-line wrapper around native `<dialog>` (`showModal`, `close`, backdrop click, focus restore). |
| `src/components/CommandPalette.tsx` | Rebuild on `Dialog`: real ↑/↓/Enter handling, grouped results (destinations, actions, matching tasks), active-row indicator. |
| `src/components/AISettingsModal.tsx` | Rebuild on `Dialog`, same fields and storage logic. Add "About" (author/repo links moved from the deleted footer). |
| `src/components/Settings.tsx` | **new** — theme, AI keys, export/import, storage usage, clear-all with confirm. |
| `src/components/ui/Toast.tsx` | **new** — single toast, `aria-live`, action button, used by undo/import. |
| `src/lib/backup.ts` | **new** — `exportJson()`, `parseImport(text)` with shape validation. |

**Done when:** palette is fully keyboard-operated; settings is one dialog, not a secret gear;
export → wipe → import round-trips.

---

## Phase 5 — Accessibility & polish

- Focus ring everywhere; remove `focus:outline-none` without a replacement.
- `aria-current` on the active sidebar item; `<nav>`/`<main>`/`<ul>` semantics.
- `aria-live` for counts and toasts; `role="status"` for "Saved".
- Touch targets ≥ 44px; hover-only actions also appear on `:focus-within`.
- Reduced-motion audit; remove remaining scale bounces on buttons.
- 320 / 768 / 1280 walkthrough; 200% zoom; Lighthouse a11y ≥ 95.

---

## Phase 6 — Cleanup & proof

- Delete `AnimatedPatternCloud.tsx`, `WidgetGrid.tsx`, `Header.tsx`, `FilterBar.tsx`,
  `TaskInput.tsx`, `TodoItem.tsx`, `Tooltip.tsx` (or keep Tooltip only for icon buttons).
- Drop `canvas-confetti` unless confetti stays for "list is now empty" (then keep one call site).
- Consolidate storage to `oc.*`; keep a read-only v1 fallback.
- Add 2 test files (Vitest or `node:test` + a tiny ts runner — pick one, not both):
  `duration.test.ts`, `migration.test.ts`.
- Update `README.md` to the new structure, shortcuts, and removed features.
- Final: `npm run build`, bundle check vs baseline, 12 acceptance criteria from the PRD.

---

## Order and risk

Phases are sequential — 2 depends on 1's shell, 3 on 2's model, 4 on 3's list. Each phase ends
with a build + manual smoke test, so a bad phase is one revert.

Highest-risk item is the storage migration. Mitigation: read-only first pass, never delete the
old key, test against the exported real data from Phase 0.

Second risk is scope: note pages, custom collections, sync, and recurring tasks are all out of
v1. If a phase starts growing, cut it back to the PRD's P0 table.

---

## Decisions locked

1. **Notes** — a note is a plain-text body attached to a task, edited in the inline detail.
   Standalone note pages stay P2. No second data model in v1.
2. **Bento grid** — deleted. `WidgetGrid.tsx` goes in Phase 1, along with the view-mode toggle.
   Reordering remains, via the drag grip in the list.

Both decisions are reflected in Phases 1 and 3. Nothing else in the plan changes.
