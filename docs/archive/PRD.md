# PRD — Overclocked: Obsidian-clean task workspace

Status: **archived (implemented / superseded)** — this was the v1 refactor brief. The current
product is described in [`../../README.md`](../../README.md); remaining work lives in
[`../ROADMAP.md`](../ROADMAP.md). Kept for historical reference.

---

## 1. Problem

The app is a feature-rich single-column task screen: a full-screen WebGL shader, a greeting
header, a filter pill bar, a 1,000-line draggable "bento" view, and three modals. Nothing tells
you where you are or what you are looking at. There is one flat list of tasks, five fixed
categories, and no way to navigate — only filter.

The refactor turns it into a calm, navigable workspace with a persistent sidebar: the layout
language of a note-taking app (Obsidian) applied to tasks.

## 2. Goals

| # | Goal | Measure |
|---|---|---|
| G1 | Orient in under 2 seconds | Sidebar shows all destinations + counts at all times |
| G2 | Capture a task in under 3 seconds | One visible composer, `n` focuses it, `Enter` saves |
| G3 | Read calmly | One accent color, no gradients, no glass, no shader, ≤ 3 font sizes per screen |
| G4 | Never lose a task | Undo on delete, dead-simple JSON export, safe storage migration |
| G5 | Keyboard-first | Every frequent action has a shortcut; visible focus at all times |
| G6 | Less code than today | Delete `WidgetGrid` (1,061 lines) and `AnimatedPatternCloud` (221 lines) |

## 3. Non-goals (v1)

- No accounts, sync, server, or collaboration.
- No markdown rendering engine, wiki links, backlinks, or graph view.
- No custom collections/folders (fixed five in v1; see P2).
- No mobile app, no PWA install prompt.
- No analytics, telemetry, or crash reporting.

## 4. User and jobs

One user: you, on a laptop, working locally. Jobs:

1. "Get it out of my head" — dump a task or a paragraph of tasks.
2. "What do I do now?" — open Today, scan, complete.
3. "Where did that thing go?" — search or browse a collection.
4. "Keep a note with this task" — attach context that isn't a title.
5. "Back this up" — export before clearing the browser.

## 5. Information architecture

```
Sidebar (248px)                 Main (max 720px)
├─ Workspace name + collapse    ├─ Top bar: breadcrumb · search · ⌘K
├─ Search (/)                   ├─ Page title + count + progress
├─ Smart lists                  ├─ Composer (inline, always visible)
│   Inbox        (active)       ├─ Task rows (grouped)
│   Today        (due ≤ today)  │   Each row can expand to a note
│   Upcoming     (due > today)  └─ Empty state / footer count
│   All
│   Completed
├─ Collections (5 fixed)
│   Work / Personal / Design / Urgent / General
└─ Footer: theme · settings · backup
```

One surface, no view modes. The bento grid and its drag geometry are removed. Reordering stays,
as drag on a grip handle inside the list.

**Naming:** Inbox = all incomplete, unsorted. Today = incomplete with `dueDate <= today` or no
date and `priority = high` (keeps the list honest on day one). Upcoming = `dueDate > today`.
Completed = completed, newest first.

## 6. Core flows

### F1 — Capture
`n` or click composer → type title → optional chips (collection, due, estimate, priority) →
`Enter` saves and keeps focus for the next task. `Esc` collapses. No modal, no mode switch.

### F2 — Brain dump
Composer has a "Paste notes" affordance (`⌘Enter`). Paste text → extract → preview chips of
found tasks → `Add all`. Existing parser and security rules are reused unchanged.

### F3 — Complete
Click checkbox or press `x` on the selected row. Row fades, moves to Completed. Confetti only
when the visible list reaches zero — not on every task.

### F4 — Delete with undo
Delete (button, `Backspace`) removes the row instantly and shows a toast: "Task deleted · Undo"
for 6s, `⌘Z` also restores. "Clear completed" is undoable the same way (batch restore).

### F5 — Note on a task
Select a row → `Enter` or click the title opens an inline detail under the row: title (editable),
note body (plain text, autosaved 400ms), collection, due date, estimate, priority. Collapse with
`Esc`. This is the "note-taking" surface in v1 — no separate note objects.

### F6 — Find
`/` focuses search (filters within the current view). `⌘K` opens the palette: destinations,
actions, and matching task titles. Arrow keys move, `Enter` runs, `Esc` closes.

### F7 — Backup
Settings → Export JSON (`oc-tasks-YYYY-MM-DD.json`). Import validates shape, reports "Imported
42 tasks", and is undoable.

## 7. Requirements

### P0 — must ship

| ID | Requirement |
|---|---|
| R1 | Persistent sidebar with smart lists, collections, live counts; collapses to 0 on `<900px` behind a menu button, overlay + scrim on mobile |
| R2 | Single task surface: title, count, progress, composer, list. Remove view-mode toggle, bento view, WebGL background, footer credit bar |
| R3 | `dueDate?: string` (YYYY-MM-DD) on tasks; native date input in composer and detail |
| R4 | Inline task detail with `notes` field, autosaved |
| R5 | Undo for single delete, clear-completed, and import (toast + `⌘Z`) |
| R6 | Empty states: no tasks at all, empty collection, no search results, no completed tasks — one sentence each, one action |
| R7 | Sidebar collections can't hide data: `General` reachable; the unreachable priority filter is removed, not left in state |
| R8 | Storage migration to `oc.tasks.v2` that reads `focusflow_todos_v1`, preserves order and fields, and does not delete the old key for one release |
| R9 | Theme applied before first paint (no dark flash in light mode); default follows `prefers-color-scheme` |
| R10 | Command palette is fully keyboard-operable (↑ ↓ Enter Esc), with `role="dialog"`, `aria-modal`, focus trap, focus restore |
| R11 | All icon-only buttons have `aria-label`; all interactive targets ≥ 32×32 (44 on touch); visible `:focus-visible` ring |
| R12 | Remove `user-scalable=no` / `maximum-scale=1` from viewport |
| R13 | Respect `prefers-reduced-motion`: no shader (gone), no confetti, no layout springs |

### P1 — should ship

| ID | Requirement |
|---|---|
| R14 | Export / import JSON with validation and rollback on malformed input |
| R15 | Global keys: `n` new, `/` search, `⌘K` palette, `j/k` or ↑/↓ move selection, `x` toggle, `e` edit, `Enter` open detail, `Backspace` delete, `⌘Z` undo, `Esc` back |
| R16 | Total remaining estimate in the page header ("4 tasks · ~1h 10m") |
| R17 | Root error boundary + toast on storage failure (quota, private mode) instead of silent `console.error` |
| R18 | Unit tests for duration parse/format and the storage migration (the two places a bug silently eats data) |
| R19 | Single storage namespace `oc.*`; `storage` event keeps two tabs in sync |

### P2 — later

- Custom collections (create / rename / reorder / delete).
- Standalone notes (title + body, not attached to a task).
- Sidebar width drag; persisted per user.
- Recurring tasks; tags; sort modes.

## 8. Data model

```ts
type Priority = 'low' | 'medium' | 'high';
type Category = 'Work' | 'Personal' | 'Design' | 'Urgent' | 'General';

interface Todo {
  id: string;
  title: string;
  notes?: string;             // NEW — plain text
  completed: boolean;
  priority: Priority;
  category: Category;
  dueDate?: string;           // NEW — 'YYYY-MM-DD'
  estimatedTime?: string;     // keep string for compatibility; minutes derived
  createdAt: number;
  updatedAt?: number;         // NEW
  completedAt?: number;
}
```

Derived, not stored: `estimateMinutes` (parse `15m` / `1h` / `2h 30m`), counts, progress.
Array order is the user's order; no `order` column.

**Migration.** Read v2 → else v1 → else sample tasks. Accept an empty array as a valid saved
state (today, deleting every task resurrects the samples on reload — this is a bug, not a feature).
Write v2 only after a successful read of the merged result.

## 9. Keyboard map

| Context | Key | Action |
|---|---|---|
| Global | `⌘K` / `Ctrl+K` | Command palette |
| Global | `/` | Focus search |
| Global | `n` | Focus composer |
| Global | `⌘Z` | Undo last destructive action |
| List | `↑` `↓` / `k` `j` | Move selection |
| List | `x` / `Space` | Toggle complete |
| List | `Enter` | Open inline detail |
| List | `e` | Edit title |
| List | `Backspace` / `Delete` | Delete with undo toast |
| Composer | `Enter` | Save task |
| Composer | `⌘Enter` | Extract from pasted notes |
| Anywhere | `Esc` | Close detail/dialog/search, clear selection |

## 10. Quality bars

- **A11y:** WCAG 2.2 AA contrast for text and UI; no color-only status (priority always paired
  with a label or shape); dialogs are native `<dialog>` or fully trapped; zoom allowed to 200%.
- **Performance:** no animation loop; first interaction < 1s locally; no layout shift on load;
  bundle ≤ 170 KB gzip JS. Remaining Motion usage: list reorder, dialog, toast.
- **Resilience:** localStorage read/write wrapped; corrupt JSON → samples + toast, never a blank
  screen; error boundary at root.
- **Copy:** sentence case, no exclamation marks, no "successfully", no emoji. Empty states say
  what is empty and what to do next.

## 11. Acceptance criteria

1. Fresh load: sidebar, page title, composer, and list visible; no shader; theme matches OS and
   does not flash on reload.
2. `n` → type → `Enter` → task appears at top of Inbox and in its collection; composer keeps focus.
3. Set due date to today → task appears in Today; tomorrow → Upcoming, not Today.
4. Complete a task → leaves Inbox, appears first in Completed; no confetti unless list is now empty.
5. Delete a task → toast with Undo; `⌘Z` restores it at its previous index.
6. Delete every task, reload → still empty (samples do not return).
7. Reload with data from the old app version → all tasks, categories, estimate strings preserved.
8. `⌘K` → type "work" → ↑/↓ → Enter → navigates to Work; focus returns to where it was.
9. Tab through the whole app: every control shows a focus ring; no keyboard trap outside dialogs.
10. 320px wide: sidebar hidden behind menu; list and composer usable; no horizontal scroll.
11. Lighthouse a11y ≥ 95; no console errors.
12. `WidgetGrid.tsx` and `AnimatedPatternCloud.tsx` are deleted; `npm run build` passes.

## 12. Risks

| Risk | Mitigation |
|---|---|
| Storage migration loses tasks | Read-only first pass; never delete old key in the same release; test with real export |
| Removing bento view annoys you | Confirm before Phase 3; keeping it costs a second design language |
| Sidebar + list feels empty on wide screens | Cap content at 720px, center it, keep sidebar quiet; no filler panels |
| Due dates make the app feel like a chore | Optional, no overdue red everywhere; one quiet "Today" list |
| Scope creep into a notes app | v1 notes are a plain text body per task; standalone notes are P2 |

## 13. Rollout

Six phases, each independently shippable (see `REFACTOR-PLAN.md`). Phase 1 alone changes the
feel; Phases 2–6 pay down data, accessibility, and code debt.
