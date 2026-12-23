# Toolbox Expansion — Architecture & Execution Plan

Status: **Proposed, not implemented.** Review before executing.

Scope: expand Overclocked To-Do from a task app into a private-capable, public-ready
collection of local tools (PDF, images, text/data) without operating a server.

Related: [ROADMAP.md](ROADMAP.md) (existing task-app work), [SECURITY.md](SECURITY.md),
[DESIGN-SYSTEM.md](DESIGN-SYSTEM.md), [AGENTS.md](AGENTS.md).

## 1. Decision

Build a **static-first, local-first PWA on a CDN, with no backend for v1**.

- Keep **React 19 + Vite 6 + TypeScript + Tailwind CSS 4**. Do not adopt Next.js or another
  SSR framework.
- Add **React Router v7 in Data mode** (`createBrowserRouter` + route-level `lazy`) for real,
  bookmarkable URLs and lazy-loaded tools. Do not adopt framework mode or SSR.
- Make `/` a **feature launcher landing page** in Overclocked's own visual language. The task
  workspace moves to `/tasks`; tools stay under `/tools/...`.
- A tool either runs entirely in the visitor's browser, or it is not part of v1. There is no
  upload endpoint, account system, application database, or shared API key.
- Each device owns its data. Task/settings persistence moves to **IndexedDB** through existing
  ROADMAP items; no central database scales with users.
- If a must-have conversion cannot run reliably in a browser, add it later as an isolated,
  ephemeral service with explicit upload disclosure and hard limits. Do not bend the local
  architecture to accommodate it now.

Why this shape:

- Static assets are cheap to scale on a CDN and leave almost no server attack surface.
- Processing on the visitor's device means no per-user compute or storage bill, and no
  cross-user data store to breach.
- It works from a phone without a spare PC, VPN, port forwarding, or an always-on machine.
- It reuses the existing stack and design system.

### Not in v1

- Native mobile/desktop apps, accounts, login, cross-device sync, team sharing.
- Server-side conversion, cloud file storage, shared API keys.
- A custom plugin framework, monorepo, or SSR/SEO rewrite.
- Local-only private networking as the primary deployment method.
- Copying Jellykit's UI, layout, copy, icons, assets, or code. Feature parity is not the goal.
- Recent-file history, thumbnails, or automatic copies in v1 (stricter than Jellykit's storage).

## 2. Architecture

```text
Static CDN (HTML, JS, CSS, self-hosted fonts)
└─ React shell
   ├─ /                      Feature launcher landing (folder cards)
   ├─ /tasks                 Existing task workspace (lazy-loaded)
   ├─ /tools                 Tool directory + search (same registry)
   └─ /tools/:category/:tool Lazy-loaded tool chunk
        └─ Web Worker / WASM when needed → result Blob → download

Device only:
IndexedDB: tasks, collections, settings
localStorage: pre-paint theme only
Files: memory during processing; never stored by default
No backend, no cookies, no cross-device data
```

The access gate (Cloudflare Access for a restricted beta) is a hosting-layer feature in front of
the same static site. It is not part of the app's data architecture.

### Stack decisions

| Concern | Decision |
| --- | --- |
| UI | Existing React 19, Vite 6, TypeScript, Tailwind 4, Motion, Lucide and design tokens; no Jellykit UI |
| Landing | Own folder-card feature launcher at `/`, generated from the feature/tool registry |
| Routing | React Router v7 Data mode (`createBrowserRouter`, route `lazy`); browser URLs; host SPA fallback |
| Tool loading | Static registry metadata + `import()` per tool; never load PDF/image libraries in the entry chunk |
| Heavy processing | Browser APIs first, Web Workers for heavy work, WASM only where it is proven acceptable |
| Persistence | IndexedDB; `localStorage` remains only for the synchronous theme boot script |
| Delivery | Static `dist/` build on Cloudflare Workers Static Assets (recommended); Cloudflare Pages or Netlify acceptable |
| Access | Public static site, optionally gated by Cloudflare Access during review/beta |
| Tests | Existing Vitest/Testing Library + browser-level smoke tests for critical flows |

### Routes and navigation

- `/` — feature launcher landing page with folder cards. It links to the task workspace and
  shipped tools; it does not render the task workspace itself.
- `/tasks` — existing task workspace, lazy-loaded so the landing page does not pay for its code.
- `/tools` — searchable tool directory grouped by category (same registry as the landing page).
- `/tools/<category>/<tool>` — one tool, for example `/tools/pdf/merge`.
- Unknown route — real not-found page with a link back to the landing page.
- Unknown paths must serve `index.html` on the static host (SPA fallback); do not use hash URLs.
  On Cloudflare Workers Static Assets, configure
  `assets.not_found_handling: "single-page-application"` in Wrangler configuration.
- Task views can stay internal state for now. Do not URL-encode every existing view as part of
  this work.
- The command palette searches the feature/tool registry as well as tasks, so the landing page is
  the main visual entry point, not the only way to navigate.

### Landing page and UI direction

Reference: [Glassmorphism Folder Cards by Kedhareswer Naidu](https://21st.dev/@kedhareswer/components/glass-folder-cards).
Use it for the **folder-card concept and interactions only**: grouped folders, opening a folder to
fan out clickable feature items, and lightweight motion. Do not install or paste that component,
and never copy Jellykit's frontend, layout, copy, icons, assets, or code. Build our own React
components with Overclocked's tokens, typography, Lucide icons, and voice.

Visual rules:

- Stay in the existing [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) language: quiet surfaces, one accent,
  theme tokens, no raw colors. The current contract forbids gradients and glass. Translate the
  reference into solid tokenized folder cards first.
- If a frosted/translucent surface is still wanted, update `DESIGN-SYSTEM.md` first and include
  readable contrast, a solid fallback when transparency is reduced, and a low-end phone
  performance check. Do not add a glass effect by bypassing tokens.
- No new heavy animation/3D/WebGL dependency for the landing page. Use existing Motion/CSS
  patterns; motion must be meaningful and respect `prefers-reduced-motion`.

Content and navigation:

- The landing page is generated from the same feature/tool registry as `/tools`, search, and the
  command palette. Do not hard-code a second list of cards.
- Start with a **Tasks** folder linking to `/tasks` and a **PDF** folder containing **Merge PDF**
  once it ships. Add Images, Text & data, and other folders only when they contain at least one
  shipped tool. No dead links or fake "coming soon" features.
- Opening a folder reveals real links. Activating an item navigates with client-side routing, not
  a full page reload. `/tools` remains the full directory for search and future categories.
- Folders render only when needed; the landing page must not import PDF/image/task-workspace
  chunks just to show the cards.

Interaction and accessibility:

- Every tool/feature item is a real link. The folder toggle is a real button with an accessible
  name and expanded state; Enter/Space opens it, Tab reaches every item, Escape closes it and
  returns focus to the toggle.
- Navigation must work without hover. On touch devices, tap opens the folder; pointer-lean and
  hover effects are desktop-only enhancements.
- With reduced motion enabled, skip scroll assembly, pointer lean, fan-out, and drop-in
  animations; open/close instantly and keep all content visible.
- Meet the same WCAG 2.2 AA gates as tools: visible focus, keyboard access, contrast, zoom, and
  no interactive element nested inside another link or button.

MVP and later polish:

- **Ship the simple version first:** a responsive grid of 2D folder cards with open/close and a
  short fade/slide, generated from the registry. It must be usable on a phone before any fancy
  effects exist.
- Defer scroll-driven folder assembly, pointer-tilt, 3D perspective, drag-to-add files, and
  decorative drop-in animations to a later polish pass. Add them only if they stay within the
  landing performance budget and pass accessibility checks.
- Landing-page smoke tests cover: `/` renders, the Tasks folder reaches `/tasks`, the PDF folder
  reaches `/tools/pdf/merge` once shipped, keyboard-only use works, reduced motion works, and no
  heavy tool chunk loads on `/`.

### Tool module boundary

Each tool is a folder that owns its UI, validation, processing, limits, and tests:

```text
src/tools/pdf/merge/
  meta.ts          # slug, title, description, category, accept, limits, lazy component
  MergePdf.tsx     # tool UI
  mergePdf.ts      # pure processing logic
  mergePdf.test.ts
  mergePdf.worker.ts   # only when processing is heavy
```

Rules:

- The registry stores small metadata and lazy imports. It must not import PDF.js, image codecs,
  or other heavy libraries at startup.
- A tool handles its own inputs, options, limits, and errors. PDF split is not "a processor";
  it is its own tool.
- Share only plumbing that has at least two real users: file picker, download, worker runner,
  error boundary, progress UI. Do not create a generic conversion framework in advance.
- Cancel and cleanup are part of every heavy tool: terminate the worker, release large buffers,
  and revoke object URLs after download.
- Self-host bundled workers, fonts, and WASM assets such as PDF.js workers/cmaps. Do not fetch
  runtime code from third-party CDNs.
- Keep the tool registry entry responsible for feature detection and clear unsupported-browser
  messages. Never silently fail or return a corrupt file.

### Separating Tasks from Tools

`src/App.tsx` currently coordinates the task workspace at the root. Before adding many routes:

1. Wrap the existing app in the router and verify no task behavior changes.
2. Move task orchestration into its own feature/route module served at `/tasks`, with the root
   `/` becoming the feature launcher.
3. Let a shared shell own top-level navigation between Home, Tasks and Tools. Tool categories
   belong to the tool area, not the task sidebar.

Do this incrementally. Do not combine the refactor with task data-model changes.

## 3. Data and storage

- **IndexedDB is the durable local database.** ROADMAP item 4 covers moving tasks and settings;
  item A1 (collection IDs) still comes first per that document. Complete A1 and item 4 before a
  public launch so strangers do not become migration testers.
- Tools should not add another task store. New tool preferences, if needed, go through the same
  IndexedDB helper. The first tools can be stateless and persist nothing.
- **Files are not stored in IndexedDB by default.** Read, process, return a download, release.
  A future "drafts" feature needs its own retention, quota, and privacy design.
- **No recent-file history, thumbnails, or automatic copies in v1.** This is deliberately stricter
  than Jellykit. If retention is added later, copies and thumbnails are opt-in, erasable, and
  never sent anywhere.
- Request persistent storage where supported (`navigator.storage.persist()`), but do not imply
  data is permanent. Clearing site data, private browsing, or losing the device loses it.
- **No cross-device sync.** JSON export/import and existing backups are the only way to move
  data between devices. Do not partially build sync into storage.
- IndexedDB is not encrypted at rest. Device lock and full-disk encryption are the protection;
  any XSS on the origin can read local data. Keep the storage honest in UI copy.
- ROADMAP item 5 adds the PWA with `vite-plugin-pwa`. Use `registerType: 'prompt'` and show an
  explicit reload prompt when a new version is ready. Cache the shell and cache previously opened
  tool chunks on demand; do not eagerly precache every heavy tool bundle, and never cache user
  files or results. PWA offline support improves mobile use but is not a public-launch security
  gate.

## 4. Tool selection

| Stage | Tools | Notes |
| --- | --- | --- |
| First vertical slice | Merge PDF | Proves routing, file limits, worker processing, download, mobile use, and tests |
| Next PDF pack | Split, extract/reorder, rotate, images → PDF, PDF → images | Enforce page and byte limits; clear errors for encrypted/corrupt files |
| Image pack | Convert, resize, compress, strip metadata | Feature-detect browser codec support; do not promise unsupported formats |
| Text/data pack | JSON format/validate, Base64, diff, hashes, UUID | Lower priority; self-contained and cheap to test |
| Experimental | OCR, short audio/video via WASM | Only after real phone benchmarks; label device/desktop limits |

Not in v1: PDF → Word/Excel, Office → PDF, strong PDF compression, large video transcoding,
archive extraction without bomb limits, or any arbitrary code/command runner.

Limits are product features, not error handling added later: per-tool file size, page count, and
concurrency caps with a readable explanation when exceeded. Test the largest promised input on
real mobile browsers before advertising it.

### Quality gates for every tool

- **Performance budgets:** record the current shell's JS/CSS size in Phase 0, then set budgets
  for the initial shell and per-tool lazy chunks. No PDF/image/OCR library may enter the initial
  bundle. A tool that exceeds its budget needs an explicit reason, not a silent increase.
- **Accessibility:** target WCAG 2.2 AA for keyboard access, visible focus, labels, error
  announcements, contrast, and reduced motion. No workflow may depend on drag-and-drop alone.
  Follow the existing [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) contract.
- **Browser matrix:** verify current desktop Chrome, Edge, Firefox and Safari, plus iOS Safari
  and Android Chrome for tools advertised as phone-compatible. Feature-detect at runtime and
  explain unsupported combinations instead of failing mid-conversion.
- **Local diagnostics:** errors and URLs never include file contents or filenames. A user may
  explicitly copy diagnostics for a bug report; remote error reporting is not enabled by default.

### Practices adopted from Jellykit's public browser-tool model

Use these behavior ideas without copying its UI or breadth:

- **Per-tool "Good to know" notes and capability checks.** Show accepted formats, limits, and
  what will happen before work starts; detect missing browser features (workers, encoders, file
  APIs) and explain unsupported cases instead of failing mid-run.
- **Automated no-egress assertion.** The browser smoke test for each tool fails if processing
  contacts any origin outside the app. This turns the local-processing promise into a test.
- **Honest result checks.** Validate that outputs parse/open, show input vs output size or page
  count where useful, and say when a result did not improve (for example, compression made no
  gain) instead of claiming success.
- **Failure keeps the user's work.** Oversized files, memory exhaustion, or a parser error show
  a clear message and keep the selected inputs/options so the user can adjust limits or try
  another browser; long jobs show progress and can be cancelled.
- **On-demand heavy engines.** Load a large WASM/browser engine only on the tool that needs it;
  keep the landing page and task workspace free of it.
- **Defer Jellykit's aggressive features.** Browser-side video re-encoding, PDF editing/signing/
  redaction, OCR, and strong PDF compression stay out of v1 until the simpler PDF/image tools
  prove reliable on phones.

## 5. Hosting, access, and scale

- Deploy the production build as static files. **Cloudflare Workers Static Assets** is the
  recommended target for a new Cloudflare project: point `assets.directory` at `dist`, set
  `assets.not_found_handling` to `single-page-application`, and no Worker script is required for
  a purely static site. Cloudflare Pages still works, but Cloudflare is focusing new features and
  optimizations on Workers; Netlify remains a reasonable alternative. The choice does not change
  application code.
- No spare PC is required. Do not make Tailscale or a home tunnel the primary access path;
  Tailscale is only useful for previewing a dev copy while that PC is awake.
- During review/beta, put **Cloudflare Access** in front of the site and allow only chosen email
  addresses. This needs no VPN or PC. Access can protect both custom domains and `workers.dev`
  preview URLs. For a public launch, remove the gate after the checklist in section 6 passes.
- Use HTTPS (provided by the host), a custom domain managed with 2FA, and hosting billing
  alerts. Verify current bandwidth, build, and Access limits before launch.
- **Scaling is static delivery plus visitor hardware.** There are no database connections or
  per-user server storage to saturate. Code-split tools so visitors download only the libraries
  they open, cache hashed assets aggressively, and keep HTML uncached so deploys take effect.
- Costs and limits to watch: CDN egress, first-load size of WASM/tool chunks, and visitor
  memory on phones. Heavy server-side processing would be a new cost and abuse surface, not a
  free extension of static hosting.

## 6. Security baseline for a public deployment

The largest risks are a compromised deploy pipeline serving altered JavaScript, XSS reading
local data, hostile files exploiting parsers, and privacy claims that stop being true. A strict
CSP cannot protect against malicious first-party code, so deployment controls matter as much as
headers.

### Deployment and supply chain

- Use passkeys/2FA on the hosting account, GitHub, and domain registrar; restrict who can
  deploy; protect production branches and deployment tokens. Know how to roll back to the
  previous deployment and rotate a compromised token.
- Protect preview deployments too. Do not expose secrets or production data to previews.
- Keep the dependency count small, commit the lockfile, enable Dependabot/Renovate and audit in
  CI, and pin GitHub Actions to full commit SHAs.
- Never load runtime scripts from third-party origins. Bundle the libraries the app uses.

### Headers and CSP

- Serve the authoritative CSP as an HTTP response header, not only a `<meta>` tag. Keep one
  policy source so production headers, the pre-paint theme hash, and Vite dev HMR adjustments
  cannot drift.
- Production script policy stays `'self'` plus the theme hash; no `'unsafe-inline'` or
  `'unsafe-eval'` for scripts. Add `worker-src` or `'wasm-unsafe-eval'` only for tools that need
  them, never as a blanket relaxation.
- Keep `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, restricted `connect-src`
  (self + official AI endpoints only while that feature exists), and restricted `img-src`.
- Add `Strict-Transport-Security`, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`,
  a strict `Referrer-Policy`, and a `Permissions-Policy` that denies unused sensors.
- `public/_headers` is applied to static assets on Cloudflare Workers Static Assets, but other
  hosts may ignore it. Verify the real deployed response headers; passing locally without a
  header-aware server proves nothing.

### Untrusted input and files

- React escapes text. Render Markdown only through a maintained sanitizer. Preview untrusted
  HTML/SVG only in a sandboxed iframe without same-origin or script permission. Never inject raw
  user content with `innerHTML` or `dangerouslySetInnerHTML`; never pass user text to `eval`.
- Treat every file, filename, and metadata field as hostile. Validate types and size before
  processing and enforce structural limits during parsing (pages, dimensions, archive entries,
  expanded size).
- Files are parsed in Web Workers to keep the UI responsive. Workers are not a security
  boundary against browser parser bugs, so keep parsers patched and reject unsupported inputs.
- No third-party analytics, ads, or tracking scripts by default. If usage counts become
  necessary, use a cookie-free aggregate service and update the privacy copy before enabling it.
- AI keys remain bring-your-own-key and session-only by default. Never ship a shared provider
  key in the client. XOR-obfuscated local key storage is convenience, not encryption, and is
  readable by any script on the origin.

### Honest privacy and testing

- The default claim is "files are processed on this device and never uploaded." Every new tool
  must satisfy it. A future server tool must say "this file is uploaded" before the file picker
  and must not inherit the local-processing claim.
- Publish a short privacy page that matches actual behavior, including local-only storage and
  the loss of data when browser storage is cleared.
- Test encrypted and corrupt PDFs, oversized files, cancellation, repeated runs, export/import,
  and a real mobile viewport. Add a deployed smoke test for critical paths plus a response-header
  check. Test offline/update behavior when the PWA ships.

### Availability and client errors are separate signals

- **v1 baseline:** use an external uptime check for the public URL and a scheduled browser smoke
  test of a core flow (open the app, load a tool, convert a tiny bundled sample). This detects a
  total outage, expired certificate, broken deploy, or missing lazy chunk without collecting any
  visitor data. Your own use is a useful canary but not an alert: it misses regional failures,
  stale-cache differences, and device/file-specific failures.
- **Client-side errors** (parser failures, out-of-memory, worker crashes) stay local by default
  through error boundaries and copyable diagnostics. A user can report them with a bug link.
- **Optional aggregate error telemetry:** only if public volume makes manual reports inadequate.
  A small same-origin Worker endpoint can write allowlisted events to Workers Analytics Engine:
  app version, tool slug, error category, browser family, and coarse stack — never file contents,
  filenames, full URLs, or user identifiers. Rate-limit and size-limit the endpoint, disclose it
  in the privacy page, and treat it as a backend surface. Do not add third-party session replay
  or error SDKs without a new privacy and CSP review.

## 7. Optional later work

### Server-side converters

Only start when a required tool cannot work in a browser and uploads are acceptable:

- Separate origin and service, no cookies, no access to app local data or AI keys.
- Stateless or ephemeral jobs with hard file-size, page, CPU, memory, and time limits; one or
  few concurrent jobs per user; rate limits and bot/abuse protection.
- Fixed, allowlisted conversion adapters. Never shell-interpolate filenames or accept arbitrary
  commands, URLs, or options.
- Non-root worker, read-only runtime, minimal network egress, and disposable temporary storage.
- Delete inputs and outputs automatically after a short TTL; do not log file contents, and
  disclose the retention window.
- Treat hosting, egress, queueing, and abuse handling as ongoing costs and operational work.

### Public discovery and other extensions

- If search traffic to tool landing pages matters, prerender static landing HTML for tool routes
  or add a small static marketing layer (for example Astro) around the React tools. Do not move
  the task workspace or tool logic to SSR for this.
- Accounts, sync, sharing, payments, or hosted storage are a separate product architecture.
  Do not bolt them onto device storage without an explicit auth, storage, and encryption design.

## 8. Execution plan

### Phase 0 — Review and baseline

- [ ] Approve the v1 decisions: static only, no backend, browser-only tools, no sync.
- [ ] Approve the landing direction: `/` as an Overclocked-styled folder-card launcher; the
  21st.dev component is an interaction reference only, and no Jellykit UI or copy is reused.
- [ ] Choose host and beta access: Cloudflare Workers Static Assets + Access recommended; note
  Netlify alternative.
- [ ] Pick the first tool (Merge PDF recommended) and the next two tools.
- [ ] Decide whether search discovery is a launch goal. If it is, move prerendered landing pages
  into Phase 1 instead of waiting for Phase 4.
- [ ] Record baseline: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, initial
  shell bundle sizes, and the browser test matrix.
- [ ] Set shell and per-tool performance budgets from that baseline.

**Done when:** choices are recorded here, budgets are written down, and the baseline checks pass.

### Phase 1 — Shell, routing, and static delivery

- [ ] Add React Router v7 Data mode with `/` (landing), `/tasks`, `/tools`,
  `/tools/:category/:tool`, not-found route, and route-level lazy loading.
- [ ] Add the small feature/tool registry and a tool page layout. No heavy tool library in the
  entry chunk. The landing page, directory, search, and command palette read this registry.
- [ ] Build the simple first landing page: own-token folder cards, Tasks folder → `/tasks`, basic
  open/close, real links/buttons, keyboard support, touch support, and reduced-motion handling.
  No scroll assembly, pointer-lean, 3D, or drag-to-add yet.
- [ ] Move the task workspace from `/` to `/tasks` incrementally; shared top-level navigation; no
  behavior or task-data changes in the same commit.
- [ ] Configure static deploy (Workers Static Assets, preview behind Access), host SPA fallback,
  cache headers, and HTTP security headers. Resolve the CSP single-source setup with Vite dev.
- [ ] Add a deployed header/CSP check and basic routed smoke test, including keyboard-only
  landing navigation and confirming no task/tool library loads on `/`.

**Done when:** the landing page reaches `/tasks`, direct URLs and refresh work on a phone-sized
viewport, the task tests still pass, the deployed response has the intended headers, and no
backend exists.

### Phase 2 — First tools

- [ ] Merge PDF end to end: file limits, worker processing, cancellation, friendly errors,
  capability/limit notes, output validation, and download on desktop and phone.
- [ ] Register Merge PDF in the PDF folder so the landing page exposes it automatically; verify
  the folder opens/fans out to the tool by mouse, touch, and keyboard.
- [ ] Add the no-egress assertion to the Merge PDF browser smoke test so an unexpected network
  request fails the test.
- [ ] Finish the PDF pack, adding shared helpers only when a second tool needs them.
- [ ] Add the image pack with feature detection, limit notes, and format limits.
- [ ] Add text/data tools as capacity allows.
- [ ] Add per-tool tests for processing and limits; browser smoke tests for the first few tools.

**Done when:** the landing page reaches Merge PDF, each shipped tool makes no network request
while processing, does not persist user files, stays responsive, passes the quality gates, and
fails clearly on unsupported or oversized input while preserving the selection.

### Phase 3 — Public launch readiness

- [ ] Complete ROADMAP A1 and the IndexedDB migration (item 4) before public launch; test
  migration from real existing data.
- [ ] When the PWA ships (item 5), verify prompt updates, offline behavior, and that heavy tool
  chunks are not eagerly precached. It is not a launch gate.
- [ ] Complete every applicable item in section 6; verify production headers on the real host.
- [ ] Add an external uptime check and a scheduled browser smoke test against production, with
  an alert destination you actually read.
- [ ] Turn on dependency updates, deploy protections, rollback access, billing alerts, and a
  privacy page that matches behavior.
- [ ] Provide a feedback path (issue link plus copyable diagnostics) that never sends files or
  filenames automatically.
- [ ] Run a restricted pilot (Access) on several phones/desktops, then remove the gate if the
  site is meant to be public.

**Done when:** the security checklist is complete, migrations and backups are tested, and the
launch is either intentionally public or intentionally behind Access.

### Phase 4 — Only if justified

- [ ] Polish the landing page with pointer-lean, scroll assembly, or fan-out effects only if they
  stay within the performance budget and pass keyboard, touch, and reduced-motion checks.
- [ ] Add an isolated ephemeral converter service for a specific must-have tool.
- [ ] Add prerendered landing pages if search discovery is a priority.
- [ ] Design sync/accounts separately if cross-device data becomes required.

## 9. Remaining sign-off

- Landing page: `/` as Overclocked-styled folder-card feature launcher; the 21st.dev component
  is an interaction reference only. No Jellykit frontend, copy, assets, or code.
- First tool and next two tools: _to decide in Phase 0_.
- Hosting choice: Cloudflare Workers Static Assets recommended; Netlify acceptable.
- Public launch: after Phase 3; keep Access until then.
