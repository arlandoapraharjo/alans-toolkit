# Overclocked To-Do — Roadmap

Status: **Items 1–3 shipped; A1 follow-up and Items 4–5 open**

> [!NOTE]
> Items 1–3 (**Custom Collections**, **Subtasks**, and **Recurring Tasks**) have been implemented.
> The security hardening pass in [archive/ACTION-PLAN.md](archive/ACTION-PLAN.md) is complete.
> Remaining work: the **A1** `collectionId` follow-up below, then Items 4–5 (**IndexedDB** and **PWA**).
>
> Expanding the app into a toolbox of local tools (PDF, images, text/data) is planned separately in
> [EXPANSION-PLAN.md](EXPANSION-PLAN.md). That plan depends on Items 4–5 for public launch.

## Remaining work

| ID | Item | Effort | Notes |
| :--- | :--- | :--- | :--- |
| A1 | Migrate `Todo.category` (display name) to immutable `collectionId`; keep v2 key read-only for one release; protect a `general` collection. Carried over from the archived action plan. | ~1 day | Do before further collection features. |
| 4 | Storage move: `localStorage` → IndexedDB | Medium | Details below. |
| 5 | PWA: manifest, icons, service worker, offline | Medium | Details below. |

## Shipped beyond the original roadmap

- ASCII backdrop gallery: built-in presets plus local import of GIF/video/image/text as ASCII animation
  (`oc.ascii.v1`, IndexedDB `oc-ascii-gallery`).
- Optional pixel-burst effects (`oc.pixelEffects.v1`), ink theme transition, directional view
  transitions, and rolling counters.
- Drag-click guard so finishing a reorder does not trigger row actions.

---

## 1. Custom Collections — **Shipped**

Implemented via `useCollections` (`oc.collections.v1`) with 8 Lucide icons, inline create/rename/delete in `Sidebar`, `General` protection, symmetric undo, and dynamic AI/quick-add integration. (Follow-up: migrating `Todo.category` to an immutable `collectionId` is still open as **A1** above.)

### Data Model Change
- Add `Collection` interface:
  ```ts
  export interface Collection {
    id: string;        // stable slug or UUID (e.g. 'work', 'col-...')
    name: string;      // display label (max 32 chars)
    order: number;     // sidebar display order
    createdAt: number;
  }
  ```
- On `Todo`: replace `category: Category` with `collectionId: string` (keep `category?: string` optional during v2→v3 read-only fallback).
- Storage key: `oc.collections.v1` (or embedded in `oc.tasks.v3` / IndexedDB store). Keep `oc.tasks.v2` and `focusflow_todos_v1` **read-only** for one release.

### Migration Risk
- **Orphaned tasks**: If a user deletes a collection, tasks referencing it could become unreachable in sidebar views.
  - *Mitigation*: Reassign tasks in a deleted collection to a protected `general` fallback collection (cannot be deleted) and make collection deletion undoable.
- **Duplicate names / slugs**: Renaming or importing backups with conflicting names.
  - *Mitigation*: Key tasks by immutable `collectionId` rather than display name; normalize/deduplicate on import.

### Test Plan
- Unit tests for v2 → v3 migration: verifies all 5 default collections are seeded, existing `category` strings map to matching `collectionId`s, and `oc.tasks.v2` is left untouched.
- Unit tests for `deleteCollection` reassigning tasks to `general` and `undo` restoring both the collection and task links.
- Backup `parseBackup` tests: accepts both legacy `category` and new `collectionId` payloads.

---

## 2. Subtasks (One Level)

Allow breaking a task into a single-level checklist of subtasks with a compact progress indicator (`2/5`) on the parent `TaskRow`.

### Data Model Change
- Add `Subtask` interface and optional field on `Todo`:
  ```ts
  export interface Subtask {
    id: string;
    title: string;     // max 150 chars
    completed: boolean;
  }

  // On Todo:
  subtasks?: Subtask[];
  ```
- Derived on render (not stored): `doneCount = subtasks.filter(s => s.completed).length`, `totalCount = subtasks.length`.

### Migration Risk
- **Low**: `subtasks` is an optional array on `Todo`; existing tasks without `subtasks` behave identically.
- **Import/Normalization**: Malformed or nested subtasks from JSON imports could bloat or crash rendering.
  - *Mitigation*: `normalizeTodo` strips any nested `subtasks` beyond one level, caps array length (e.g. 50), and trims/caps titles at 150 chars.

### Test Plan
- Unit tests in `tasks.test.ts`: `normalizeTodo` validates subtask shape, drops empty titles, and coerces `completed` to boolean.
- Component tests for `TaskRow` / `TaskDetail`: toggling a subtask updates the `done/total` badge on the parent row without marking the parent complete; deleting a subtask is undoable or persisted cleanly.

---

## 3. Recurring Tasks

Support `daily`, `weekly`, `weekdays`, and `monthly` recurrence rules that spawn the next scheduled instance when a task is completed.

### Data Model Change
- Add `RecurrenceRule` and optional field on `Todo`:
  ```ts
  export type RecurrenceRule = 'daily' | 'weekly' | 'weekdays' | 'monthly';

  // On Todo:
  recurrence?: RecurrenceRule;
  ```
- On completion (`toggleTodo` transitioning `false -> true` when `todo.recurrence` is set):
  - Compute `nextDueDate` from `todo.dueDate ?? todayISO()`:
    - `'daily'`: +1 day
    - `'weekly'`: +7 days
    - `'weekdays'`: +1 day, skipping Saturday (`6`) and Sunday (`0`) to Monday
  - Spawn a new incomplete `Todo` with a fresh `id`, `dueDate: nextDueDate`, `completed: false`, and reset subtask `completed` flags if `subtasks` exist.

### Migration Risk
- **Double-spawning on undo/re-toggle**: Uncompleting and re-completing the same task could create duplicate future instances.
  - *Mitigation*: Record `spawnedNextId?: string` (or check if an active task with the same title + `nextDueDate` + `recurrence` already exists) and include the spawned task in the `undo` snapshot if needed.
- **Timezone drift**: Using UTC math instead of local calendar dates shifts dates around midnight.
  - *Mitigation*: Use local `Date(y, m - 1, d)` arithmetic matching `src/lib/date.ts`.

### Test Plan
- Unit tests for `nextRecurrenceDate(fromISO, rule)` covering month/year boundaries, leap years, and Friday → Monday weekday rollover.
- `useTodos` tests: completing a recurring task marks it complete AND inserts the next instance with the expected `dueDate`; completing a non-recurring task does not spawn anything.

---

## 4. Storage Move: localStorage → IndexedDB

Move primary task, collection, and settings persistence from synchronous `localStorage` to `IndexedDB` (via `idb-keyval`, ~600 B gzipped) with a versioned migration, keeping JSON export as a safety net.

### Data Model Change
- Introduce a `StorageAdapter` interface (`loadTasks()`, `saveTasks()`, `loadCollections()`, `saveCollections()`) backed by an IndexedDB store (`oc-workspace`, stores `tasks` and `meta` with `schemaVersion: 3`).
- Keep `oc.theme` in `localStorage` so the pre-paint `<script>` in `index.html` remains synchronous and flash-free.
- Keep `oc.tasks.v2` in `localStorage` read-only after migration.

### Migration Risk
- **Async hydration race**: IndexedDB reads are async, so user edits or `beforeunload`/`pagehide` during the first ~50ms could race with initial hydration.
  - *Mitigation*: Track `hydrated: boolean` in `useTodos`; show a non-blocking skeleton until hydrated and block writes until initial migration completes.
- **Private browsing / quota errors**: Safari/Firefox private modes may reject IndexedDB transactions.
  - *Mitigation*: Catch IDB errors, fall back to in-memory state + `localStorage` if available, and surface `storageError` banner with a one-click JSON export button.
- **Cross-tab sync**: `storage` events do not fire for IndexedDB.
  - *Mitigation*: Use `BroadcastChannel('oc.sync')` to notify other tabs on commit so they reload from IndexedDB.

### Test Plan
- Unit tests with `fake-indexeddb` in Vitest:
  - Cold start with `oc.tasks.v2` in `localStorage` migrates into IndexedDB and sets `schemaVersion: 3` without deleting `oc.tasks.v2`.
  - Subsequent loads read from IndexedDB directly.
  - Simulated IDB failure surfaces `storageError` without crashing.
  - `BroadcastChannel` message triggers reload in a second hook instance.

---

## 5. PWA (Offline-First Installable App)

Make Overclocked installable on desktop and mobile with offline asset caching.

### Data Model Change
- No task data model changes required.
- Add `public/manifest.webmanifest` (`name`, `short_name`, `display: "standalone"`, `background_color`, `theme_color`, `icons`: 192×192, 512×512, maskable).
- Register a service worker (`vite-plugin-pwa` with Workbox `generateSW` or a minimal precache SW) that precaches static Vite build assets (including self-hosted Geist fonts) and uses `NetworkOnly` for external AI API hosts (`generativelanguage.googleapis.com`, `api.openai.com`, `api.anthropic.com`).

### Migration Risk
- **Stale service worker cache**: Users could remain stuck on an older bundle after a deploy.
  - *Mitigation*: Use `registerType: 'prompt'` (or `autoUpdate` with `Toast`: `"Update available · Reload"`), and never cache AI API responses.
- **CSP conflict**: Service worker registration requires `worker-src 'self'` (or falls back to `default-src 'self'`).
  - *Mitigation*: Verify production CSP in `index.html` permits `'self'` workers and manifest fetch (`manifest-src 'self'`).

### Test Plan
- `npm run build` produces `dist/manifest.webmanifest` and `dist/sw.js` with all JS/CSS/woff2 assets precached.
- Manual / Playwright offline check: load app once, toggle offline in DevTools, reload page, verify app boots, fonts render, and local tasks/offline heuristic parser still work.
- Lighthouse PWA & Accessibility audit after build.
