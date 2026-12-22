# Agent Guide — Overclocked To-Do

Concise working rules for this repo. The old phase-by-phase execution prompt is preserved in git
history; current work lives in [`ROADMAP.md`](ROADMAP.md).

## Project

React 19 · Vite 6 · Tailwind v4 · Motion 12 · TypeScript strict · Vitest + Testing Library.
Local-first, no backend. Tasks and collections live in `localStorage` (`oc.tasks.v2`,
`oc.collections.v1`); AI settings in `oc_todo_ai_settings_v2`; ASCII settings in `oc.ascii.v1` and
imported ASCII items in IndexedDB (`oc-ascii-gallery`).

## Commands

```bash
npm run dev
npm run lint
npm run typecheck
npm test
npm run test:coverage
TZ=America/New_York npm test   # required when touching dates/times
npm run build
```

CI runs audit, lint, typecheck, coverage, tests in `America/New_York`, and build.

## Rules

- Use design tokens in `src/index.css` (`bg`, `surface`, `border`, `fg`, `muted`, `subtle`, `accent`,
  …). No raw `zinc-*` or hex colors in TSX. Keep the quiet aesthetic from
  [`DESIGN-SYSTEM.md`](DESIGN-SYSTEM.md): one accent, no gradients/glass, motion only when meaningful,
  respect `prefers-reduced-motion`.
- Prefer existing helpers/components. Ask before adding a dependency above ~10 KB gzipped.
- Never return a value mutated inside a React `setState` updater; validate against current state or
  a ref before calling `setState`.
- Keep one source of truth for the active local calendar day (`todayISO()` / `useToday()`); use
  local-date helpers from `src/lib/date.ts` rather than UTC math.
- React already escapes rendered text. Sanitize AI output; do not strip `data:` / `javascript:`
  substrings from ordinary task titles.
- Every persisted record goes through `normalizeTodo` / `parseBackup` validation. Keep old storage
  keys read-only during migrations.
- One logical change per commit, conventional messages (`fix:`, `feat:`, `test:`, `chore:`).
  Run lint, typecheck, and relevant tests before committing.

## Docs map

- [`../README.md`](../README.md) — product overview, setup, project structure, shortcuts.
- [`ROADMAP.md`](ROADMAP.md) — active roadmap and remaining work (A1, IndexedDB, PWA).
- [`DESIGN-SYSTEM.md`](DESIGN-SYSTEM.md) — tokens, components, keyboard/ARIA contract.
- [`SECURITY.md`](SECURITY.md) — threat model and mitigations.
- [`archive/`](archive/README.md) — completed historical plans (do not edit as current state).
