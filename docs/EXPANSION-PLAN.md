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
- Add **React Router in library mode** for real, bookmarkable tool URLs and lazy-loaded tools.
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

## 2. Architecture

```text
Static CDN (HTML, JS, CSS, self-hosted fonts)
└─ React shell
   ├─ /                      Tasks (existing workspace)
   ├─ /tools                 Tool hub + search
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
| UI | Existing React 19, Vite 6, TypeScript, Tailwind 4, Motion, Lucide |
| Routing | React Router, library mode; browser URLs; SPA fallback on the host |
| Tool loading | Static registry metadata + `import()` per tool; never load PDF/image libraries in the entry chunk |
| Heavy processing | Browser APIs first, Web Workers for heavy work, WASM only where it is proven acceptable |
| Persistence | IndexedDB; `localStorage` remains only for the synchronous theme boot script |
| Delivery | Static `dist/` build on Cloudflare Pages/Workers (recommended) or Netlify |
| Access | Public static site, optionally gated by Cloudflare Access during review/beta |
| Tests | Existing Vitest/Testing Library + browser-level smoke tests for critical flows |

### Routes and navigation

- `/` — existing task workspace.
- `/tools` — searchable tool hub grouped by category.
- `/tools/<category>/<tool>` — one tool, for example `/tools/pdf/merge`.
- Unknown route — real not-found page with a link back to tools.
- Unknown paths must serve `index.html` on the static host (SPA fallback); do not use hash URLs.
- Task views can stay internal state for now. Do not URL-encode every existing view as part of
  this work.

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

`src/App.tsx` currently coordinates the task workspace. Before adding many routes:

1. Wrap the existing app in the router and verify no task behavior changes.
2. Move task orchestration into its own feature/route module.
3. Let a shared shell own top-level navigation between Tasks and Tools. Tool categories belong
   to the tool area, not the task sidebar.

Do this incrementally. Do not combine the refactor with task data-model changes.

## 3. Data and storage

- **IndexedDB is the durable local database.** ROADMAP item 4 covers moving tasks and settings;
  item A1 (collection IDs) still comes first per that document. Complete A1 and item 4 before a
  public launch so strangers do not become migration testers.
- Tools should not add another task store. New tool preferences, if needed, go through the same
  IndexedDB helper. The first tools can be stateless and persist nothing.
- **Files are not stored in IndexedDB by default.** Read, process, return a download, release.
  A future "drafts" feature needs its own retention, quota, and privacy design.
- Request persistent storage where supported (`navigator.storage.persist()`), but do not imply
  data is permanent. Clearing site data, private browsing, or losing the device loses it.
- **No cross-device sync.** JSON export/import and existing backups are the only way to move
  data between devices. Do not partially build sync into storage.
- IndexedDB is not encrypted at rest. Device lock and full-disk encryption are the protection;
  any XSS on the origin can read local data. Keep the storage honest in UI copy.
- ROADMAP item 5 adds the PWA. Cache the shell and previously opened tools for offline use;
  never cache user files or results. Prompt before activating an update and test stale-cache
  behavior.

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

## 5. Hosting, access, and scale

- Deploy the production build as static files. Cloudflare Pages/Workers is recommended because
  it supports response headers, SPA routing, and Access on the same platform; Netlify is a
  reasonable alternative. The choice does not change application code.
- No spare PC is required. Do not make Tailscale or a home tunnel the primary access path;
  Tailscale is only useful for previewing a dev copy while that PC is awake.
- During review/beta, put **Cloudflare Access** in front of the site and allow only chosen email
  addresses. This needs no VPN or PC. For a public launch, remove the gate after the checklist in
  section 6 passes.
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
  deploy; protect production branches and deployment tokens.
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
- `public/_headers` is only honored by compatible hosts. Verify the real deployed response
  headers; passing locally without a header-aware server proves nothing.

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
- [ ] Choose host and beta access: Cloudflare + Access recommended; note Netlify alternative.
- [ ] Pick the first tool (Merge PDF recommended) and the next two tools.
- [ ] Record baseline: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

**Done when:** choices are recorded here and the baseline checks pass.

### Phase 1 — Shell, routing, and static delivery

- [ ] Add React Router, `/tools`, `/tools/:category/:tool`, not-found route, and lazy loading.
- [ ] Add the small tool registry and a tool page layout. No heavy tool library in the entry chunk.
- [ ] Move the task workspace behind `/` incrementally; shared top-level navigation; no behavior
  or task-data changes in the same commit.
- [ ] Configure static deploy (preview behind Access), SPA fallback, cache headers, and HTTP
  security headers. Resolve the CSP single-source setup with Vite dev.
- [ ] Add a deployed header/CSP check and basic routed smoke test.

**Done when:** direct URLs and refresh work on a phone-sized viewport, the task tests still pass,
the deployed response has the intended headers, and no backend exists.

### Phase 2 — First tools

- [ ] Merge PDF end to end: file limits, worker processing, cancellation, friendly errors, and
  download on desktop and phone.
- [ ] Finish the PDF pack, adding shared helpers only when a second tool needs them.
- [ ] Add the image pack with feature detection and format limits.
- [ ] Add text/data tools as capacity allows.
- [ ] Add per-tool tests for processing and limits; browser smoke tests for the first few tools.

**Done when:** each shipped tool makes no network request while processing, does not persist
user files, stays responsive, and fails clearly on unsupported or oversized input.

### Phase 3 — Public launch readiness

- [ ] Complete ROADMAP A1, IndexedDB migration (item 4), and PWA (item 5); test migration from
  real existing data and verify offline/update behavior.
- [ ] Complete every applicable item in section 6; verify production headers on the real host.
- [ ] Turn on dependency updates, deploy protections, billing alerts, and a privacy page that
  matches behavior.
- [ ] Run a restricted pilot (Access) on several phones/desktops, then remove the gate if the
  site is meant to be public.

**Done when:** the security checklist is complete, migrations and backups are tested, and the
launch is either intentionally public or intentionally behind Access.

### Phase 4 — Only if justified

- [ ] Add an isolated ephemeral converter service for a specific must-have tool.
- [ ] Add prerendered landing pages if search discovery is a priority.
- [ ] Design sync/accounts separately if cross-device data becomes required.

## 9. Remaining sign-off

- First tool and next two tools: _to decide in Phase 0_.
- Hosting choice: Cloudflare recommended; Netlify acceptable.
- Public launch: after Phase 3; keep Access until then.
