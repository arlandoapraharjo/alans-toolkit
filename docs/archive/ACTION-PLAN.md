# Action Plan — Review Follow-up, Security & QOL

Status: **archived (completed)** · Baseline commit: `23cad81` · Scope: security, correctness, QOL, a11y, tooling, docs.

> [!NOTE]
> All items in this plan shipped except **A1** (`collectionId` migration), which moved to
> [`../ROADMAP.md`](../ROADMAP.md). The file is kept as a historical record; see the
> [archive index](README.md) for the current doc set.

**How to execute:** work top to bottom, one item per commit, conventional message. Each item lists where to change, what to verify, and effort. Check the box when done and tick the commit line in §9. Run `npm run lint && npm run typecheck && npm test && npm run build` before every commit; add or adjust a test whenever the item is testable. Do not change behaviour outside the listed items — if you find something new, append it to §10 instead of fixing it silently. `docs/AGENTS.md` global rules still apply (tokens, no new deps, quiet aesthetic).

---

## 0. Baseline (verified, do not regress)

| Check | Result |
| :--- | :--- |
| `npm test` | 89 passed / 16 files, ~73 s |
| `npm run lint` | clean |
| `npm run typecheck` | clean |
| `npm run build` | 482 KB raw / 149 KB gz JS, 35 KB CSS |
| `npm audit --omit=dev` | **0 vulnerabilities** |
| `npm audit` (full) | **1 high** (dev chain: `vite@6.4.3` → `launch-editor`) |
| Git | 67 tracked files, conventional commits, no secrets in history |

---

## 1. Security findings

Severity is for a **local-first app with no backend**. There is no server to breach; the assets are the user's API key and their task data in `localStorage`.

| ID | Sev | Finding | Evidence |
| :--- | :--- | :--- | :--- |
| V1 | **Critical** | Hardcoded, live-looking API key in the working tree | `mcp_client_21st.py:31` (`DEFAULT_KEY = "21st_sk_9862a849…"`) |
| V2 | **High (dev)** | 1 high advisory in the dev toolchain; dev server exposed to LAN | `npm audit`; `vite.config.ts` `server.host: true` |
| V3 | **Medium** | Security headers in `<meta>` are ignored by browsers; README claims are false | `index.html:15-16` |
| V4 | **Medium** | `script-src 'unsafe-inline'` weakens CSP for one inline script | `index.html:12` |
| V5 | **Medium** | API key storage is reversible XOR+base64 and **fails open to plaintext** | `aiSettings.ts:16-24, 105` |
| V6 | **Low-Med** | Key redaction misses current OpenAI key formats | `aiParser.ts:92-98` |
| V7 | **Low** | AI output array length is unbounded (no `maxItems`) | `aiParser.ts:39-57, 409` |
| V8 | **Low** | `postinstall` runs `npm install` through a shell (supply-chain pattern) | `package.json:11`, `scripts/ensure-platform-bindings.cjs:53` |
| V9 | **Info** | `.env.example` advertises `VITE_*` keys nothing reads — would be inlined into the public bundle if wired up | `.env.example`, no `import.meta.env` usage in `src/` |
| V10 | **Info** | No CSP report endpoint; `frame-ancestors` impossible via meta | `index.html` |

**Confirmed non-issues** (checked, keep it that way): no `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, `srcdoc`; no secret in git history (`git log -S`); React escapes all rendered text; `parseBackup` caps imports at 5000 and normalises every record; `normalizeTodo` builds fresh objects so imported `__proto__` cannot pollute; all `target="_blank"` links carry `rel="noopener noreferrer"`; Gemini key is sent as a header, never a query param.

- [x] **V1 — Rotate the key, then delete the file.** The key in `mcp_client_21st.py:31` is gitignored and **not** in history, but sits in the working tree. Revoke/rotate it in the 21st.dev dashboard; delete `mcp_client_21st.py` and `__pycache__/`; if the client is still wanted, keep it outside the repo and read `TWENTYFIRST_API_KEY` from env only — no `DEFAULT_KEY` constant. *15 min. Do this first.*
- [x] **V2 — Patch the dev chain, narrow the dev server.** `npm audit fix`; bump `vite` to the patched 6.x (or 7.x only if `@vitejs/plugin-react` and `@tailwindcss/vite` allow it); change `server.host: true` → `false` in `vite.config.ts`; add `npm audit --omit=dev --audit-level=high` to CI. Re-run build/tests after the bump. *30 min.*
- [x] **V3 — Real security headers, or honest docs.** `<meta http-equiv="X-Content-Type-Options">`, `X-Frame-Options` and `frame-ancestors` are ignored in meta tags; the README implies protection that does not exist. Add a static-host header file (`public/_headers` for Netlify/Cloudflare Pages, `vercel.json` for Vercel, or an nginx snippet in docs) with `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`; remove the ineffective meta tags from `index.html` (keep CSP + referrer); rewrite the README CSP section to state what is enforced where. *45 min.*
- [x] **V4 — Hash the inline script.** Only the pre-paint theme script (`index.html:19-29`) needs `'unsafe-inline'`. Compute its `sha256`, put `'sha256-…'` in `script-src`; keep `'unsafe-inline'` in `style-src` (Tailwind/Motion set inline styles). Extend the `devCsp` Vite plugin to relax `script-src` in dev only. Verify theme applies before paint and no CSP violations in console. *20 min.*
- [x] **V5 — Key storage: fail closed, be honest.** `obfuscate()` returns the plaintext key on error (`aiSettings.ts:21-23`); `btoa` throws on non-Latin-1. Return `''`/throw on failure, encode UTF-8 via `TextEncoder`; keep `session` as default; make the "Device" option show a one-line warning that any script on the origin can read it; add a test that `obfuscate` never returns the input unchanged for a non-empty key. Do **not** add AES and call it encryption. *1 h.*
- [x] **V6 — Redaction formats.** Extend `maskSensitiveInfo` with `sk-proj-`, `sk-svcacct-`, `sk-ant-api03-` and a generic `sk-[A-Za-z0-9_-]{16,}` rule; tests in `aiParser.test.ts`. *15 min.*
- [x] **V7 — Cap AI output.** Add `maxItems: 50` to `buildJsonSchema` / `buildGeminiSchema` and `.slice(0, 50)` in `sanitizeParsedTasks`. *15 min.*
- [x] **V8 — Supply chain.** Replace the `postinstall` + `shell: true` auto-install with plain `optionalDependencies` (already present) plus a docs note; if the script stays, drop `shell: true` and pass args as an array. *20 min.*
- [x] **V9 — Dead env template.** Delete `.env.example` (nothing reads `import.meta.env`) **or** wire it deliberately and state in the file header that `VITE_*` values are compiled into the public bundle. *10 min.*

---

## 2. Correctness bugs

| ID | Bug | File |
| :--- | :--- | :--- |
| B1 | `formatDue` is one day early west of UTC | `lib/date.ts:81` |
| B2 | Default model IDs appear invented; AI calls will 404 | `services/aiSettings.ts:37-41` |
| B3 | `addCollection`/`renameCollection` return a flag set inside a `setState` updater | `hooks/useCollections.ts:56-84`, `App.tsx:123-138` |
| B4 | Mutations read a stale `todosRef` | `hooks/useTodos.ts:186, 236-241` |
| B5 | Local parser invents `15m` for every task | `services/aiParser.ts:570` |
| B6 | First run seeds 6 fake tasks | `hooks/useTodos.ts:11-22` |
| B7 | Header percent ignores the active filter | `App.tsx:66-69` |
| B8 | Deleting a collection is not undoable, but the task reassignment is | `App.tsx:140-152` |

- [x] **B1 — Timezone-safe dates.** `new Date(Date.UTC(y,m-1,d)).toLocaleDateString(...)` renders the previous day in any negative-offset timezone (verified: `2026-01-05` → `Sun, Jan 4` in `America/New_York`). Pass `timeZone: 'UTC'` or format from the ISO parts without a `Date`. Test + run under `TZ=America/New_York` (T2). *30 min.*
- [x] **B2 — Verify model IDs.** (Verified `gemini-3.5-flash-lite`, `gpt-6-luna`, `claude-haiku-5-5` against provider docs.) Check each provider's docs and set real IDs for Gemini, OpenAI, Claude; update the `SettingsDialog` placeholder if it hardcodes one. If they are intentional placeholders, leave the field empty by default and require an explicit choice so a wrong default fails loudly. *30 min.*
- [x] **B3 — Return the real result.** Validate against the current `collections` value *before* calling `setState`, return that boolean; never return a variable mutated inside an updater. Add a test with two updates queued in the same tick. *30 min.*
- [x] **B4 — Functional updates.** Convert `toggleTodo`/`deleteTodo` to `setTodos(prev => …)` and derive the undo snapshot inside the updater (or mirror state synchronously in the same callback, not in an effect). Test: two deletes in one `act()` leave the right list and undo snapshot. *30 min.*
- [x] **B5 — Don't invent estimates.** Default `estimatedTime` to `undefined`; only set it when a duration matched. *10 min.*
- [x] **B6 — Sample data.** Pick one: (a) empty first run, (b) explicit "Load sample tasks" button in the empty state (recommended — one button, no schema change), (c) keep seeding but tag todos with `sample: true` and offer "Remove samples". *30 min.*
- [x] **B7 — Percent scope.** Compute over `visible`, or label it "All tasks". *10 min.*
- [x] **B8 — Symmetric undo.** Include the deleted collection in the undo snapshot so undo restores the collection *and* its task links (one entry, one label). *45 min.*

---

## 3. QOL & UX (found in the second pass)

| ID | Issue | File |
| :--- | :--- | :--- |
| Q1 | "System" theme is pinned to the first-load OS value | `App.tsx:80-87`, `index.html:19-29` |
| Q2 | Today/Upcoming/overdue don't roll over at midnight | `lib/date.ts:31`, `lib/nav.ts:23,60,98`, `App.tsx:54-62` |
| Q3 | Composer keeps priority/category after adding a task | `Composer.tsx:98-114` |
| Q4 | Palette can't open completed tasks; task search ignores notes | `CommandPalette.tsx:140-153`, `App.tsx:64-65, 112-117` |
| Q5 | Palette ignores custom collection icons | `CommandPalette.tsx:52-58, 104-110` |
| Q6 | `stripQuickAddToken` removes the first substring match anywhere | `lib/quickAdd.ts:100-105` |
| Q7 | `parseMinutes('1.5h')` → 300 minutes | `lib/duration.ts:7` |
| Q8 | Storage-error banner offers no way to save the data | `App.tsx:225-229` |
| Q9 | View and sort reset on every reload | `App.tsx:42-43` |
| Q10 | No `theme-color` for mobile browser chrome | `index.html` |
| Q11 | Escape in the search box doesn't clear it | `shell/TopBar.tsx:44-52` |

- [x] **Q1 — Real "System" theme.** The pre-paint script already falls back to `prefers-color-scheme`, but the mount effect immediately writes `oc.theme`, freezing the app to whatever the OS was on first load. Store `'system' | 'light' | 'dark'` (default `'system'`), handle the value in the inline script, add the third option to `SettingsDialog` (3-way segmented control), and listen to `matchMedia('(prefers-color-scheme: dark)')` changes when in system mode. Only write on explicit toggle. *45 min + test.*
- [x] **Q2 — Midnight rollover.** `todayISO()` is only re-evaluated when the `useMemo`s re-run; an open tab shows yesterday's Today/Upcoming/overdue for hours. Add `useToday()` (timer to the next local midnight, re-arms on wake) and thread today's date into `viewTodos`, `countViews`, `groupByDueDate`, `formatDue` (or keep the hook as a dependency that forces recompute). Test with fake timers. *1 h.*
- [x] **Q3 — Reset the composer fully.** `submit()` resets title, due date, estimate and recurrence but leaves `priority` and `category`; set `!high` once and the next ten tasks silently inherit it. Reset both to `'medium'` / `'General'` after submit, matching the other fields. *10 min.*
- [x] **Q4 — Palette opens any task.** `onOpenTask` switches to `category:<cat>`, which filters out completed tasks, so `activeOpenId` drops it and nothing happens. Route completed tasks to `completed` (and active ones to `all` if their category is unknown) or stop gating `openId` on `visibleIds`. Also include `notes` and `category` in the palette's task match, like the TopBar search. *30 min.*
- [x] **Q5 — Palette collection icons.** Drop the hardcoded `CATEGORY_ICONS` map; pass `collections` into `CommandPalette` and look up the icon (fallback `Folder`). *15 min.*
- [x] **Q6 — Token removal by span.** `stripQuickAddToken` uses `input.indexOf(raw)`; in `"fridge plan fri"`, removing the `fri` token deletes the `fri` inside "fridge". Have `parseQuickAdd` return `start`/`end` offsets on each token and slice by them (keep `stripQuickAddToken(input, raw)` as a wrapper or update the one caller in `Composer.tsx:213`). Regression test for that exact string. *30 min.*
- [x] **Q7 — Decimal durations.** `parseMinutes` matches `(\d+)` so `"1.5h"` matches `5h` = 300 min instead of 90. Either support decimals (`1.5h` → 90) or make `EstimateCombobox` reject a decimal before committing. Add tests for `1.5h`, `1h 30m`, `1.5` and garbage. *20 min.*
- [x] **Q8 — Escape hatch on storage failure.** When `localStorage.setItem` throws, memory is the only copy and the banner is text only. Add an "Export JSON" button to the banner using `exportTodos(todos)`. *10 min.*
- [x] **Q9 — Remember view and sort.** Persist `view` and `sort` in `localStorage` (validate on read: a `category:` view whose collection was deleted falls back to `inbox`). *30 min.*
- [x] **Q10 — Mobile chrome colour.** Add `<meta name="theme-color">` for light (`#fbfbfa`) and dark (`#0f0f11`) and update it in the theme effect; matches the tokens already in `index.css`. *10 min.*
- [x] **Q11 — Escape clears search.** In `TopBar`, `onKeyDown` Escape with a non-empty query clears it (and blurs). `type="search"` already hides the native clear button, so this is the keyboard path. *10 min.*
- [x] **Q12 — Collection persistence failures are silent.** `useCollections` swallows write errors (`useCollections.ts:48-54`) while `useTodos` surfaces a banner. Route collection write failures into the same `storageError` (or at minimum `console.warn`). Fold into A4. *15 min.*

---

## 4. Architecture & accessibility

- [ ] **A1 — `collectionId` instead of category name (L).** The structural fix behind rename/delete/orphan bugs. Follow `docs/ROADMAP.md` §1: add `Collection { id, name, icon, order }`, store `collectionId` on `Todo`, migrate `category` → `collectionId` on load, keep the v2 key read-only for one release, protect a `general` collection. Do this **before** any further collection feature, after B3/B8 so the tests exist. *Moved to [`../ROADMAP.md`](../ROADMAP.md) — still open.* *1 day.*
- [x] **A2 — Finish or drop the listbox pattern (M).** `role="listbox"` with `role="option"` children that contain buttons (toggle, delete, expand) is invalid ARIA and there is no `aria-activedescendant`. Either keep the global `j/k` handler and use plain `<ul>/<li>` with `aria-current="true"` on the selected row (**recommended**, smallest diff), or go full listbox with non-interactive options and a menu for actions. Do not leave the middle ground. Keyboard test for the chosen pattern. *30 min (option a).*
- [x] **A3 — Error boundary (S).** One class component around `<App/>`: "Something broke. Your tasks are still in this browser." with **Export JSON** (reuse `exportTodos` with the last good snapshot) and **Reload**. Test that a throwing child renders the fallback. *30 min.*
- [x] **A4 — Cross-tab collections + storage errors (S).** Add the `storage` listener `useTodos` has to `useCollections` so two tabs cannot disagree about names/collections; include Q12. *30 min.*
- [x] **A5 — `App.tsx:59-61` (S).** Replace the setState-during-render `hadToday` dance with a `useRef<boolean>` or derive `todayCleared` from a timestamp. Behaviour identical; test if feasible. *15 min.*
- [x] **A6 — Focus after keyboard delete (S).** After `Backspace`/`Delete`, move selection/focus to the next row (or previous at the end) instead of dropping focus to `<body>`. *30 min.*

---

## 5. Tooling, framework & hygiene

| ID | Item | Change |
| :--- | :--- | :--- |
| T1 | Test speed | 73 s for 89 tests, 79 % jsdom setup. Add `pool: 'vmThreads'` to `vitest.config.ts`; mark `src/lib/*.test.ts` with `// @vitest-environment node`. Target < 20 s. |
| T2 | TZ coverage | CI job (or matrix entry) running `TZ=America/New_York npm test` so B1-class bugs fail in CI. |
| T3 | Index safety | `"noUncheckedIndexedAccess": true` in `tsconfig.json`; fix the reported spots. |
| T4 | Dead config | Remove the unused `@/*` alias from `tsconfig.json` and `vite.config.ts` (zero imports use it), or adopt it everywhere — pick one. |
| T5 | Stray files | Delete `mcp_client_21st.py`, `__pycache__/` (see V1). |
| T6 | Coverage gate | Add `coverage.thresholds` for `src/lib` + `src/services` at 90 % lines/branches; wire `npm run test:coverage` into CI. |
| T7 | CI audit | Add `npm audit --omit=dev --audit-level=high`. |
| T8 | Config files not typechecked | `tsconfig.json` `include: ["src"]` skips `vite.config.ts`, `vitest.config.ts`, `eslint.config.js`. Add a `tsconfig.node.json` referenced from the root config (or extend `include`) so `tsc -b` checks them. |
| T9 | Package manager pin | Add `"packageManager": "npm@…"` matching the lockfile version for reproducible installs. |
| T10 | ESLint type-aware rules | **Optional / skip unless cheap**: `recommendedTypeChecked` would catch floating promises, but `void extract()` is used deliberately. Do not spend time fighting it. |

---

## 6. Documentation updates

- [x] **`docs/ACTION-PLAN.md`** — this file (done; linked from README).
- [x] **`README.md`** — fix the security section (V3 meta limits, V4 hashed CSP, V5 obfuscation-not-encryption, V9 no `VITE_*` keys); fix project structure (add `hooks/useCollections.ts`, `lib/quickAdd.ts`, `components/ui/*`, `docs/ROADMAP.md`, `docs/ACTION-PLAN.md`, CI); remove or implement the "audio notes (wip)" claim (no audio code exists); document the key-storage modes and the wipe.
- [x] **`docs/ROADMAP.md`** — mark Phase 5 items 1–3 (collections, subtasks, recurrence) **shipped**; keep 4–5 (IndexedDB, PWA) planned; add a "Security backlog" table pointing at V3–V9 with status.
- [x] **`docs/SECURITY.md`** (new, short) — threat model: assets (task data, provider key), attackers (malicious script on origin, malicious AI output, malicious imported JSON, another tab), current mitigations, accepted residual risk (XSS ⇒ key theft; storage is not encrypted).
- [x] **`docs/AGENTS.md`** — add rules: run tests under a negative-offset `TZ`; never return a value mutated inside a `setState` updater (B3 class); one `todayISO()` source (Q2).
- [ ] **`docs/DESIGN-SYSTEM.md`** — update only if A2 changes row semantics; document the keyboard/ARIA contract.

---

## 7. Explicitly not doing

- No router, state library, React Query, component library (Radix/shadcn), no Dexie/IndexedDB until the list is genuinely thousands of rows.
- No E2E suite until a flaky flow exists worth protecting.
- No AES/"encryption" for the API key — security theatre on a client-only origin.
- No bundle splitting yet: single chunk is 149 KB gz, lazy-loading the two dialogs saves little.
- No visual redesign; tokens and layout are consistent.
- No new features from `docs/ROADMAP.md` §4–5 in this pass.

---

## 8. Order of work & commit sequence

Security first (cheap, key is exposed), then bugs, then QOL, then architecture, then tooling, then docs.

```
fix(security): remove hardcoded MCP key and stray python client        V1
chore(deps): patch vite/launch-editor advisories                        V2
chore(dev): bind dev server to localhost                                V2
docs(security): correct header claims and add host header file          V3
fix(security): hash inline theme script in CSP                          V4
fix(security): fail closed when obfuscating the API key                 V5
fix(security): redact modern OpenAI key formats                         V6
fix(ai): cap extracted task count at 50                                 V7
chore(build): drop shell postinstall in favour of optional deps         V8
chore: remove unused .env.example                                       V9
fix(date): format due dates in UTC                                      B1
fix(ai): use verified default model ids                                 B2
fix(collections): return real success from add/rename                   B3
fix(todos): use functional updates for toggle and delete                B4
fix(ai): stop inventing a 15m estimate                                  B5
feat(onboarding): load sample tasks on request instead of seeding       B6
fix(ui): scope header progress to the active view                       B7
fix(collections): make collection deletion undoable                     B8
fix(theme): support system theme and stop pinning it on first load      Q1
fix(dates): roll Today over at midnight                                 Q2
fix(composer): reset priority and category after submit                 Q3
fix(palette): open completed tasks and search notes                     Q4
fix(palette): use collection icons from state                           Q5
fix(quick-add): remove tokens by span, not substring                    Q6
fix(duration): handle decimal estimates                                 Q7
feat(storage): offer export button on storage failure                   Q8
feat(state): persist view and sort across reloads                       Q9
feat(meta): add theme-color for mobile chrome                           Q10
fix(search): clear on Escape                                            Q11
refactor(collections): key tasks by collection id                       A1
fix(a11y): drop the half-implemented listbox role                       A2
feat(app): add an error boundary with data export                       A3
fix(collections): sync collections across tabs, surface write errors    A4 Q12
refactor(app): derive today-cleared without render-phase state          A5
fix(a11y): restore focus after keyboard delete                          A6
test: run lib tests in node and the suite under a US timezone           T1 T2
chore(ts): enable noUncheckedIndexedAccess and check config files       T3 T8
chore: remove dead alias, pin package manager, add coverage gate        T4 T6 T9
docs: security model, roadmap status, README truth pass                 §6
```

Each line is one commit, in order.

---

## 9. Definition of done

- [ ] Rotated 21st.dev key; no secret anywhere in the working tree.
- [ ] `npm audit` has no high/critical in prod deps; dev advisories patched.
- [ ] Headers enforced by the host; README says only what is true.
- [ ] CSP has no `'unsafe-inline'` in `script-src`.
- [ ] Every item in §2 and §3 has a test that failed before the fix (where testable).
- [ ] Suite runs under `TZ=America/New_York` and `TZ=Asia/Jakarta`, both green, under 30 s.
- [ ] `noUncheckedIndexedAccess` on; `vite.config.ts` / `vitest.config.ts` typechecked.
- [ ] lint / typecheck / test / build green in CI.
- [ ] `docs/SECURITY.md`, README and ROADMAP agree with the code.
- [ ] No behaviour changed outside the listed items.

---

## 10. Open questions (decide before starting the item)

1. **Hosting target (V3):** `_headers` vs `vercel.json` vs nginx — or "not deployed yet, ship `_headers`".
2. **Key storage default (V5):** keep `session`, or "never persist, re-enter per session"?
3. **B6 sample data:** remove entirely or add a "Load sample tasks" button? (recommended)
4. **B7 percent:** scope to visible list or relabel as global?
5. **Quick-add weekdays (Q6):** keep eating bare weekday words ("Plan Monday meeting" → title "Plan meeting", due next Monday), or only match them at the end of the input / require a prefix? Recommend keeping today's behaviour for now, adding a test so it is deliberate.
6. **A1 collection IDs:** now (recommended) or after this whole plan?

## 11. New findings

Append anything discovered during execution here instead of fixing it silently.
