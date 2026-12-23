# Toolbox Expansion — Architecture & Execution Plan

Status: **In execution — Phases 0–1 core and the first Phase 2 PDF slice are implemented; live
deployment, browser smoke tests, IndexedDB migration, and Phase 3 launch gates remain pending.**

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
The landing page uses the provided Glass Folder Cards component in
`src/components/ui/glass-folder-cards.tsx` (explicit user direction), populated from the shared
feature/tool registry. Never copy Jellykit's frontend, layout, copy, icons, assets, or code.

Visual rules:

- The folder cards are a deliberate, user-requested exception to DESIGN-SYSTEM.md's no-glass /
  no-gradient rule. Keep the component's self-contained CSS, generated art palette, and glass
  effect; keep the surrounding page (header, copy, captions, navigation) on theme tokens.
- Motion must stay meaningful and respect `prefers-reduced-motion` (the component disables its
  animations under reduced motion).
- No new heavy animation/3D/WebGL dependency for the landing page.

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

## 6. Security review and baseline for a public deployment

Status: **reviewed against the codebase; the gap list below is the pre-execution audit snapshot.
Controls implemented since are tracked in the Phase 0–3 checklists.**

Static hosting removes server-side application attack surface, but the whole app runs on the
visitor's origin with access to their local data, and every file the visitor opens is untrusted
input. The largest risks are a compromised deploy pipeline serving altered JavaScript, XSS reading
local data or AI keys, hostile files exploiting browser/parser bugs, exposed preview deployments,
and privacy claims that stop being true. A strict CSP cannot protect against malicious first-party
code, so deployment and supply-chain controls matter as much as headers.

### 6.1 Threat model and trust boundaries

Assets and who can reach them:

| Asset | Where it lives | Primary threats |
| --- | --- | --- |
| Tasks, collections, settings, ASCII imports | IndexedDB / `localStorage` on the device (tasks move from `localStorage` to IndexedDB in ROADMAP item 4) | Same-origin XSS, hostile imported JSON, anyone with device/profile access, cross-tab overwrite |
| AI provider API key | `sessionStorage` by default; optional `localStorage` (`oc_todo_ai_settings_v2`) | Same-origin XSS, casual local inspection, error/diagnostic leakage |
| Files and tool results | Memory only during processing; never stored by default | Hostile parser input, memory exhaustion, leaked object URLs, accidental upload |
| App shell and tool code | Static CDN (HTML, JS, CSS, WASM, workers, fonts) | Dependency compromise, deploy/account takeover, cache poisoning, stale bundle |
| Availability and domain reputation | Hosting account, DNS/domain, Cloudflare Access | Account takeover, expired certificate, misconfigured preview/access, no rollback |

Trust boundaries:

- **Untrusted:** every file, filename, metadata field, pasted text, imported JSON, AI model
  response, third-party library, and previewed document. Treat all of it as data, never code,
  markup, URL, or command.
- **Trusted only when protected:** the static origin and deploy pipeline, host configuration,
  DNS/domain, GitHub and Cloudflare accounts, the browser/OS, and self-hosted assets.
- **No backend in v1:** no cookies, accounts, shared API keys, or central user database. The CDN
  and Cloudflare Access still see normal request metadata (IP, user agent, paths, timing) in host
  logs. When the optional AI feature is used, the pasted text goes directly from the browser to the
  selected AI provider.
- **Local storage is not a security boundary against XSS.** Any script on the origin can read
  IndexedDB, `localStorage`, and `sessionStorage`. CSP, XSS prevention, and supply-chain controls
  are what protect that data; encryption at rest is not provided in v1.

### 6.2 Current-state audit snapshot

Verified in the current codebase (do not regress):

- React escapes rendered text; a source scan found no `dangerouslySetInnerHTML`, `innerHTML`,
  `outerHTML`, `insertAdjacentHTML`, `eval`, `new Function`, `document.write`, `srcdoc`, or
  `window.open` in `src/`.
- `index.html` has a `<meta>` CSP with `script-src 'self'` plus the pre-paint theme hash,
  `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, and restricted `connect-src` (self
  plus the three official AI hosts). `vite.config.ts` relaxes CSP only for the dev server.
- `public/_headers` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin`, and a basic `Permissions-Policy`.
- AI inputs are capped at 4,000 chars with control/bidi characters stripped and wrapped in
  `<untrusted_user_input>`; responses use strict schemas, are capped at 50 tasks, and have tags
  stripped. Keys are sent in headers (not query strings) and error messages are masked.
- Backup import caps arrays at 5,000 items and normalizes each record through `normalizeTodo`.
  ASCII imports cap grids at 80×40 cells and frames at 90 (GIF) / 72 (video), and revoke object
  URLs in `finally`. Task export revokes its object URL after 1 s.
- `package-lock.json` is committed, runtime dependencies are small and self-hosted, and CI runs
  `npm audit --omit=dev --audit-level=high`, lint, typecheck, coverage, timezone tests, and build.

Gaps and planned-surface risks found by this review:

- CSP is delivered only as a `<meta>` tag; `public/_headers` has no CSP, HSTS, or `frame-ancestors`,
  and the `<meta>` policy cannot enforce `frame-ancestors`. `style-src` allows `'unsafe-inline'`.
  `connect-src` allows all three AI hosts on every route. The theme hash and CSP live in more than
  one place and can drift. `_headers` is ignored by some hosts.
- `npm audit --omit=dev` does not cover build-time dev dependencies, GitHub Actions are pinned to
  tags rather than commit SHAs, and the CI workflow has no least-privilege `permissions` block.
  There is no automated dependency-update configuration or CI security test for headers, CSP
  drift, DOM sinks, or no-egress processing.
- AI key storage uses a fixed single-byte XOR plus base64 (obfuscation, not encryption) and offers
  an opt-in `localStorage` mode. `getAISettings` parses stored JSON without allowlisting provider
  or model values.
- `parseBackup` parses an unbounded string before applying the 5,000-item cap; ASCII fallback
  storage reads raw arrays without normalization; collections/AI settings are read from storage
  with light validation. These need size/depth/prototype-pollution hardening.
- No router, PWA/service worker, PDF/image libraries, sandboxed preview, Markdown renderer, or
  server converter exists yet. The findings below are launch requirements for those additions.
- Preview deployment gating, branch protection, deploy tokens, rollback procedure, and privacy page
  are not configured yet.

### 6.3 Findings and required mitigations

Each finding is a requirement; "verify" lists the evidence expected in review/CI.

#### XSS and untrusted content

- **SEC-01 — Raw HTML/DOM sinks (XSS).** Current code is clean, but Markdown, HTML/SVG previews, AI
  output, and text tools can reintroduce sinks. **Mitigation:** render untrusted content as React
  text by default; never use `innerHTML`, `dangerouslySetInnerHTML`, `outerHTML`,
  `insertAdjacentHTML`, `document.write`, `eval`, or `new Function` with user content. Add an ESLint
  or CI check that bans these sinks (and `window.open` with untrusted/blob URLs) with an explicit,
  reviewed allowlist only if a sanitized path is unavoidable. Do not use user-controlled `id`/`name`
  attributes (DOM clobbering). **Verify:** static check fails on new sinks; XSS payload fixtures
  render inert; code review of any allowlist exception.

- **SEC-02 — Markdown and rich-text rendering.** No renderer exists today. **Mitigation:** prefer
  rendering Markdown to React elements with raw HTML disabled (`skipHtml`, no `rehype-raw`); if HTML
  must be rendered, pass it through a maintained sanitizer (for example DOMPurify) with a strict
  allowlist and a URL-protocol hook allowing only `http:`, `https:`, and `mailto:` (reject
  `javascript:`, `data:`, `vbscript:`, and `file:`); disallow `style`, forms, iframes, objects,
  embeds, meta/base tags, and script-bearing SVG/MathML. Add `rel="noopener noreferrer"` to
  `target="_blank"` links. Do not load remote images in rendered Markdown by default (IP/tracking
  leak) or clearly warn/opt in. **Verify:** malicious Markdown fixtures (event handlers,
  `javascript:`/data links, obfuscated schemes, SVG/MathML, CSS URLs) produce inert output; the
  sanitizer version is pinned and updated with dependencies.

- **SEC-03 — HTML/SVG preview and blob-URL origin risk.** Previewing untrusted HTML/SVG in the app
  DOM, or opening a `blob:` URL of such a file in a new tab, gives that document the app's origin
  and access to IndexedDB, `localStorage`, and AI keys. **Mitigation:** preview untrusted HTML/SVG
  only in a sandboxed iframe with `sandbox=""` (no `allow-scripts`, `allow-same-origin`,
  `allow-top-navigation`, `allow-popups`, or `allow-forms`), `referrerpolicy="no-referrer"`, and an
  injected preview CSP (`default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'`) so
  it cannot run scripts or beacon to the network. Never navigate to or `window.open` an untrusted
  HTML/SVG blob URL; downloads use `<a download>` only. If inline SVG is ever required, use a
  dedicated sanitizer profile (forbid `<script>`, `<foreignObject>`, event handlers, external
  references) or do not support inline SVG. **Verify:** browser test confirms preview content
  cannot read parent/localStorage, open popups, navigate the top window, or make network requests.

- **SEC-04 — CSP gaps and policy drift.** Current CSP is meta-only, has `style-src 'unsafe-inline'`,
  allows AI hosts in `connect-src` on every route, and is duplicated in `index.html` and the Vite dev
  plugin. **Mitigation:** serve the authoritative CSP as an HTTP response header generated from one
  source that also verifies the theme hash; keep `<meta>` only as defense in depth. Production
  `script-src` stays `'self'` plus the exact theme hash, with no `'unsafe-inline'` or
  `'unsafe-eval'`; add `frame-ancestors 'none'`, keep `object-src 'none'`, `base-uri 'self'`,
  `form-action 'self'`, and restricted `connect-src` (self plus AI hosts only while the AI feature
  exists). Add `worker-src 'self'` (and `blob:` only if a bundled worker requires it), `manifest-src
  'self'` for the PWA, and a `frame-src` limited to the sandboxed preview mechanism when it ships.
  Add `'wasm-unsafe-eval'` only when a shipped tool needs WASM, never `'unsafe-eval'`. Keep
  `style-src 'unsafe-inline'` only while React inline style attributes require it, never allow
  untrusted style content, and consider splitting `style-src-elem`/`style-src-attr` later. Optional
  hardening after an audit: `require-trusted-types-for 'script'`. **Verify:** a build/CI test asserts
  the theme hash matches the inline script, the production HTML and deployed header carry the same
  policy, script directives contain no `'unsafe-inline'`/`'unsafe-eval'`, and the dev CSP plugin
  cannot affect `dist/`.

- **SEC-05 — Security header gaps.** `public/_headers` lacks CSP, HSTS, and `frame-ancestors`, and
  its `Permissions-Policy` covers only camera/microphone/geolocation. **Mitigation:** add
  `Content-Security-Policy` (with `frame-ancestors 'none'`), `Strict-Transport-Security:
  max-age=31536000; includeSubDomains` (add `preload` only when intentional), keep
  `X-Content-Type-Options: nosniff` and `X-Frame-Options: DENY` for legacy clients, keep a strict
  `Referrer-Policy`, and expand `Permissions-Policy` to deny unused sensors and capabilities
  (payment, USB, serial, HID, Bluetooth, MIDI, etc.) while allowing clipboard write only if copy
  buttons need it. Cache HTML with revalidation and hashed assets as immutable. `_headers` works on
  Cloudflare Workers Static Assets but not every host, so verify the real host. **Verify:** deployed
  response-header test on the production URL and preview URL covers HTML, JS/CSS/WASM assets, and
  the SPA fallback; passing a local dev server is not evidence.

#### Supply chain, deployment, and hosting

- **SEC-06 — Dependency and build-chain compromise.** New PDF/image/WASM libraries add parser and
  supply-chain risk, and dev/build dependencies can alter the shipped bundle even though
  `npm audit --omit=dev` ignores them. **Mitigation:** keep the dependency count small and the
  lockfile committed with `npm ci`; enable Dependabot/Renovate (including GitHub Actions); audit
  both production and build dependencies and review advisories; pin GitHub Actions to full commit
  SHAs; add least-privilege CI `permissions: contents: read`; avoid lifecycle-script surprises
  (test `npm ci --ignore-scripts` if the build permits); review each new dependency for maintenance,
  license, known CVEs, and bundle cost. Never load runtime scripts, workers, fonts, or WASM from
  third-party CDNs; self-host and pin bundled versions. Build and deploy only from a protected
  branch with a scoped deploy token. **Verify:** CI config review, dependency review, lockfile
  integrity, and a scan of `dist/` for unexpected external origins.

- **SEC-07 — Deploy pipeline, previews, and account takeover.** A compromised hosting, GitHub, or
  domain account can serve malicious first-party code that no CSP can stop. **Mitigation:** require
  passkeys/2FA on GitHub, Cloudflare, and the domain registrar; protect the production branch;
  deploy production only from `main` through CI; never expose secrets to preview or fork builds;
  gate preview deployments and `workers.dev` preview URLs with Cloudflare Access or disable them;
  use least-privilege, rotatable deploy tokens; keep a tested rollback procedure and know how to
  rotate a compromised token; lock the domain and keep renewal/billing alerts. Do not ship source
  maps or build metadata that contain secrets (client source is public; secrets never belong in
  it). **Verify:** unauthenticated request to every preview hostname is denied; branch protection
  and 2FA confirmed; rollback drill recorded; production build contains no secrets.

- **SEC-08 — Hosting, TLS, and availability configuration.** Misconfigured SPA fallback, stale HTML
  caching, expired certificates, or missing monitoring can break or mis-serve the app. **Mitigation:**
  rely on host-managed HTTPS with HSTS, keep HTML uncached/revalidated, cache hashed assets
  aggressively, verify SPA fallback on direct deep links, configure billing alerts, and run the
  uptime/smoke checks in 6.6. Keep the static origin free of user data so a CDN incident exposes no
  private content. **Verify:** post-deploy check covers certificate, redirects, headers, deep-link
  refresh, and rollback; scheduled check runs from outside the origin.

#### Local data, AI, and privacy

- **SEC-09 — Local storage exposed to same-origin XSS; no encryption at rest.** Tasks/collections
  live in `localStorage` today (moving to IndexedDB via ROADMAP A1/item 4), ASCII imports in
  IndexedDB, AI settings in `sessionStorage`/`localStorage`; none is encrypted. **Mitigation:** treat
  XSS prevention and supply-chain controls as the primary protection; keep files out of storage by
  default; never put sensitive data, filenames, or keys in URLs, history, logs, or diagnostics;
  validate and normalize every record read from storage or import; state honestly in the UI/privacy
  page that storage is not encrypted and clearing site data loses it. A separate origin for tools or
  AI can be considered later if the threat model requires stronger isolation. **Verify:** storage
  inventory matches the plan; normalization tests for every persisted shape; copy review.

- **SEC-10 — AI key storage and BYOK exposure.** `obfuscate()` uses a fixed single-byte XOR
  (`0x5a`) plus base64, which is trivially reversible and is not encryption; the optional device
  mode persists the key in `localStorage`. Any same-origin XSS can read the key, and `connect-src`
  permits the provider hosts. **Mitigation:** keep session-only storage as the default and label
  device storage as an unencrypted convenience with an explicit warning; never call obfuscation
  encryption; never place keys in query strings, logs, error text, analytics, or diagnostics; keep
  `maskSensitiveInfo` on every error path; send requests only to fixed official provider endpoints
  and only on explicit user action; never ship a shared key or call AI from tools/background code.
  Validate stored `provider`/`model` values against an allowlist. Consider dropping persistent key
  storage or isolating AI on a separate origin in a later security pass. **Verify:** tests cover
  key redaction, storage-mode switching purges the other tier, and network traces show keys only in
  provider request headers.

- **SEC-11 — AI prompt injection and untrusted model output.** Current controls (4,000-char input
  cap, control/bidi stripping, `<untrusted_user_input>` wrapping, strict schemas, 50-item cap, tag
  stripping, React escaping) reduce but do not eliminate prompt injection: the model can still
  return misleading tasks or markup. **Mitigation:** treat AI output as untrusted text; never
  execute it, auto-apply it without user review, or render it as HTML/Markdown without SEC-02
  sanitization; never follow URLs, commands, or tool actions from model output; keep schema
  validation, allowlisted categories, length caps, and tag stripping; cap response bytes before
  `JSON.parse`; keep errors masked; do not send local files or unrelated stored data to the
  provider. **Verify:** prompt-injection and malformed-output fixtures cannot inject markup, escape
  caps, or trigger actions.

- **SEC-12 — Privacy claims, third-party scripts, and telemetry.** No analytics, ads, or third-party
  runtime scripts exist today; AI requests leave the device when used, and the CDN/Access layer sees
  request metadata. **Mitigation:** keep third-party runtime scripts, analytics, session replay, and
  error SDKs out by default; self-host fonts and assets; publish a privacy page covering local
  storage, IndexedDB, loss on clear, AI provider transfer, and host/Access logs; scope "files are
  processed on this device and never uploaded" to local tools only. If aggregate telemetry is added
  later, use the same-origin allowlisted design in 6.6, update the privacy page and CSP first, and
  treat it as a new backend surface. **Verify:** built `dist/` has no unexpected external origins;
  privacy copy matches network behavior; diagnostics contain no filenames or file contents.

#### Untrusted files, workers, and resource limits

- **SEC-13 — Hostile file parsing (PDF, images, SVG, future archives).** New tools will parse
  untrusted files with browser decoders, PDF.js/pdf-lib, and possibly WASM; parser bugs and crafted
  documents are a real risk. PDFs can carry JavaScript/launch actions/XFA, SVGs can carry scripts and
  external references, and images can trigger huge allocations or metadata leaks. **Mitigation:**
  validate magic bytes plus MIME/extension and reject mismatches; enforce per-tool byte, page,
  dimension, frame, entry, and expanded-size limits before and during parsing; configure PDF.js with
  `isEvalSupported: false`, scripting/XFA disabled where supported, and self-hosted worker/cmaps/
  fonts; render untrusted PDFs/SVGs to canvas or inside the SEC-03 sandbox, never into the app DOM;
  parse in workers with timeouts; patch parser libraries promptly; reject encrypted/corrupt files
  with clear errors; validate that outputs open/parse before offering a download; ensure the
  metadata-strip tool removes EXIF/XMP rather than only display fields; do not ship archive
  extraction without bomb limits. **Verify:** corrupt, encrypted, oversized, scripted, and
  malformed fixtures fail safely; parser versions are tracked and updated.

- **SEC-14 — Decompression and resource exhaustion (bombs, huge inputs).** Workers keep the UI
  responsive but do not cap CPU or memory, and large buffers are duplicated during conversion.
  **Mitigation:** set hard limits for input bytes, pages, image pixels/dimensions, frames, archive
  entries, expanded bytes/compression ratio, JSON nodes/depth/string length, and text-tool input
  size; reject before allocation where possible; allow one heavy job at a time; use a worker watchdog
  with terminate/cancel; release buffers promptly; avoid `SharedArrayBuffer` and OPFS persistence in
  v1; preserve selected inputs/options and show a clear "too large/complex" message on failure.
  **Verify:** bomb and boundary fixtures fail fast without crashing the tab; documented limits are
  tested on real phones at the largest advertised input.

- **SEC-15 — ReDoS, algorithmic complexity, prototype pollution, CSV injection.** Text/data tools
  and import paths can hit catastrophic regexes, O(n²) diffs, deeply nested JSON, or unsafe object
  merges; `parseBackup` currently calls `JSON.parse` before its 5,000-item cap. **Mitigation:** do not
  offer user-supplied regex in v1; audit regexes for backtracking; cap input bytes and run work in a
  timed worker; enforce JSON depth/node/string limits; normalize into allowlisted fresh objects and
  never deep-merge untrusted JSON; ignore or reject `__proto__`, `constructor`, and `prototype`
  keys; add a byte-size limit before `JSON.parse` in backup import and validate collections, AI
  settings, and ASCII fallback/gallery records on read. If CSV export is ever added, neutralize
  formula-leading cells (`=`, `+`, `-`, `@`, tab, CR) or clearly warn. **Verify:** prototype-pollution,
  deep-JSON, huge-input, and catastrophic-regex fixtures fail safely.

- **SEC-16 — Worker/WASM isolation limits and CSP.** Workers share the origin and can reach
  IndexedDB and allowed network endpoints; WASM needs a CSP allowance and is not a guarantee against
  parser bugs. **Mitigation:** pass workers only the selected file and options — never AI keys or
  unrelated task data; serve bundled workers/WASM from self only (no remote `importScripts`); add
  `worker-src 'self'` and, only if a shipped tool needs WASM, `'wasm-unsafe-eval'` to `script-src`
  (never blanket `'unsafe-eval'`); keep `connect-src` restricted so a compromised worker cannot
  exfiltrate broadly; terminate timed-out workers. **Verify:** CSP test covers worker/WASM
  directives; worker tests assert no secrets are passed; browser test sees no external requests.

- **SEC-17 — Object URLs, downloads, and memory cleanup.** New tools will create result Blobs and
  object URLs; leaked URLs keep files in memory, and navigating to an untrusted HTML/SVG blob URL is
  an origin-level XSS (SEC-03). **Mitigation:** create and revoke object URLs in `try/finally`
  immediately after download/use; terminate workers and release `ArrayBuffer`s on cancel; never
  navigate to or open user blob URLs; download through `<a download>` with a sanitized basename
  (strip path separators/control characters, cap length) and explicit output MIME; validate output
  before offering it; never persist files; omit filenames/contents from diagnostics and URLs.
  **Verify:** tests assert object URLs are revoked on success, cancel, and error; download-name
  tests cover hostile filenames; memory check on a large file.

#### Future PWA, server converters, and verification

- **SEC-18 — Service worker/PWA cache poisoning and stale updates.** The PWA is not built yet and
  is not a public-launch gate, but if it ships before or after launch it must not cache user files,
  results, or AI responses or keep visitors on a vulnerable bundle. **Mitigation:** use
  `vite-plugin-pwa` with `registerType: 'prompt'` and an explicit reload prompt; precache only
  hashed self-hosted shell assets and cache tool chunks on demand; never cache AI responses, user
  files, results, or third-party requests; use network-only for AI hosts; keep HTML revalidated and
  service-worker updates checked; no silent `skipWaiting`; add `worker-src 'self'` and
  `manifest-src 'self'`. **Verify:** offline/update tests pass, cache contents contain only
  allowlisted self assets, and an old bundle is replaced after the prompt.

- **SEC-19 — Future server converters.** Any server-side converter creates a backend attack
  surface and must never inherit the local-only claim. **Mitigation:** follow section 7: separate
  origin/service, no cookies or access to app data/AI keys, allowlisted adapters, no shell
  interpolation, hard file/CPU/memory/time limits, rate limits and bot protection, non-root
  read-only runtime, minimal egress, ephemeral TTL deletion, no content logging, explicit upload
  disclosure before the picker, and an updated privacy page, CSP, and threat model. **Verify:** a
  separate security review and launch gate before that tool ships.

- **SEC-20 — Missing security regression tests and CI gates.** Current CI has no automated check
  for headers, CSP drift, DOM sinks, no-egress processing, or hostile files. **Mitigation:** add the
  gates in 6.4; keep them blocking for production deploys. **Verify:** the CI checks fail
  intentionally when a required header, CSP directive, sink ban, or no-egress assertion is broken.

### 6.4 Test and CI gates

Add these as blocking checks (unit/static where possible; browser/deployed checks in Phase 1–3):

- **Static/XSS:** ban DOM sinks (`dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`,
  `insertAdjacentHTML`, `eval`, `new Function`, `document.write`, raw `srcdoc`/`window.open` with
  untrusted content); scan `dist/` for unexpected external origins/scripts; test Markdown/HTML/SVG
  payload fixtures once those features exist.
- **CSP/headers:** test that the inline theme script hash matches the CSP, the built HTML and
  `_headers` derive from one policy, production `script-src` has no `'unsafe-inline'` or
  `'unsafe-eval'`, required directives/headers are present, and the deployed response headers match
  on the real host (production and preview).
- **No-egress:** each tool's browser smoke test fails on any network request outside the app origin
  while processing; AI tests explicitly allow only the selected provider endpoint. Verify the
  processing worker never requests external assets.
- **Hostile inputs:** corrupt/encrypted/oversized PDFs, scripted SVG/HTML, malicious Markdown,
  bomb/high-compression fixtures where applicable, huge/deep/prototype-pollution JSON, hostile
  filenames, EXIF-laden images; assert clear errors, preserved inputs, no crash, and no persisted
  files.
- **Storage/AI:** backup byte/depth/prototype tests; normalization tests for collections, AI
  settings, and ASCII records; key masking and storage-tier purge tests; filename/content-free
  diagnostics.
- **Supply chain/deploy:** lockfile + `npm ci`, production and build-dependency audit, Actions
  pinned to SHAs, least-privilege CI permissions, dependency-update automation, no secrets in
  `dist/`, unauthenticated preview/Access denial check, and a recorded rollback drill.

### 6.5 Launch gates

Public launch is blocked until every applicable item is true and recorded in the launch review:

- [ ] Section 6 findings are reviewed and accepted or mitigated; any accepted residual risk is
  written down (for example: same-origin XSS exposure of local data/keys, CDN/Access request logs,
  AI provider data transfer, `style-src 'unsafe-inline'` until audited).
- [ ] Production and preview responses carry the authoritative CSP, HSTS, `frame-ancestors 'none'`,
  `nosniff`, strict `Referrer-Policy`, and expanded `Permissions-Policy`; theme hash and CSP
  single-source check pass.
- [ ] No raw HTML/DOM sinks; Markdown/HTML/SVG preview controls are implemented and tested if
  shipped; sandboxed preview cannot read parent storage or reach the network.
- [ ] Supply chain and deploy controls are in place: lockfile, audits, dependency updates, SHA-pinned
  Actions, least-privilege CI, branch protection, 2FA/passkeys, scoped deploy tokens, gated previews,
  and tested rollback.
- [ ] Every shipped tool enforces limits/timeouts/cancellation, validates magic bytes and outputs,
  handles hostile/corrupt files, cleans up object URLs and workers, and passes the no-egress browser
  test.
- [ ] Existing task data and AI paths are hardened: IndexedDB migration tested (ROADMAP A1 + item
  4), backup/storage input caps and prototype-pollution tests, key masking, and honest key/storage
  copy.
- [ ] Privacy page is live and matches actual behavior; no third-party runtime scripts/analytics
  are enabled; diagnostics contain no filenames or file contents; host/Access logs and AI transfer
  are disclosed.
- [ ] External uptime check and scheduled browser smoke test are active with an alert destination
  someone reads.
- [ ] If the PWA or a server converter ships, its SEC-18/SEC-19 gates pass before it is exposed.

### 6.6 Availability and client errors are separate signals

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

Decisions recorded (2026-12-23):

- **v1 scope:** static only, no backend, browser-only tools, no sync.
- **Landing:** `/` uses the integrated Glass Folder Cards component in
  `src/components/ui/glass-folder-cards.tsx`, populated from the shared feature registry. No
  Jellykit UI, copy, assets, or code.
- **Security owner:** project owner/maintainer signs off the 6.5 launch gates. Residual risks
  accepted for pilot use (to re-review before public launch): same-origin XSS exposure of local
  data/AI keys (no encryption at rest), CDN/Access request logs, AI provider data transfer when
  BYOK extraction is used, and `style-src 'unsafe-inline'` while React inline styles require it.
- **CSP/headers single source:** `src/lib/securityHeaders.ts` plus the `securityHeaders()` Vite
  plugin generate the production header (`dist/_headers`) and the `<meta>` fallback from one theme
  script hash. Dev-server relaxation never reaches `dist/`.
- **Host and beta access:** Cloudflare Workers Static Assets (`wrangler.jsonc`,
  `assets.not_found_handling: "single-page-application"`) with Cloudflare Access for previews and
  pilot; Netlify remains an acceptable alternative. Host account setup, DNS, Access, branch
  protection, deploy token, and rollback drill are still pending.
- **Tools:** Merge PDF is the first tool; Split PDF and Images to PDF are the next two (all three
  shipped in the first Phase 2 slice). Remaining PDF/image/text tools stay deferred.
- **Search discovery:** not a v1 launch goal; prerendered landing pages remain in Phase 4.
- **Baseline before expansion:** lint and typecheck pass; `npm test` 32 files / 149 tests; build
  entry 566.65 kB (177.43 kB gzip), CSS 44.70 kB (9.27 kB gzip). `test:coverage` was already below
  thresholds at HEAD (lines 82.35%, branches 77.91%); tests added for ASCII import/storage and tool
  logic bring it to 93.94% / 85.56%. `npm audit --audit-level=high`: 0 vulnerabilities.
- **Browser test matrix (pilot):** current Chrome, Edge, Firefox, and Safari (desktop and iOS),
  keyboard-only, 360×640+ viewport, and reduced-motion mode.
- **Performance budgets (enforced by `scripts/check-dist.mjs`):** entry JS ≤ 120 kB gzip, total CSS
  ≤ 16 kB gzip, largest JS chunk including workers ≤ 350 kB gzip. Current build is roughly 113 kB
  entry, 9.5 kB CSS, 175 kB largest chunk. Heavy tool libraries must stay out of entry/landing.

- [x] Approve the v1 decisions: static only, no backend, browser-only tools, no sync.
- [x] Approve the landing direction: `/` as an Overclocked-styled folder-card launcher; the
  21st.dev component is an interaction reference only, and no Jellykit UI or copy is reused.
- [x] Review the section 6 security register; record accepted residual risks and name the
  owner/role who signs off the 6.5 launch gates.
- [x] Choose the single-source CSP/headers setup (build-time generation that verifies the theme
  hash) before Phase 1 deploy work.
- [x] Choose host and beta access: Cloudflare Workers Static Assets + Access recommended; note
  Netlify alternative.
- [x] Pick the first tool (Merge PDF recommended) and the next two tools.
- [x] Decide whether search discovery is a launch goal. If it is, move prerendered landing pages
  into Phase 1 instead of waiting for Phase 4.
- [x] Record baseline: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, initial
  shell bundle sizes, and the browser test matrix.
- [x] Set shell and per-tool performance budgets from that baseline.

**Done when:** choices are recorded here, budgets are written down, and the baseline checks pass.

### Phase 1 — Shell, routing, and static delivery

- [x] Add React Router v7 Data mode with `/` (landing), `/tasks`, `/tools`,
  `/tools/:category/:tool`, not-found route, and route-level lazy loading.
- [x] Add the small feature/tool registry and a tool page layout. No heavy tool library in the
  entry chunk. The landing page, directory, search, and command palette read this registry.
- [x] Build the landing page with the integrated Glass Folder Cards component in
  `src/components/ui/glass-folder-cards.tsx`, populated from the feature registry: Tasks folder →
  `/tasks`, PDF folder → PDF tools, real links/buttons, keyboard support, touch support, and
  reduced-motion handling. (Self-contained glass/art styling is a user-requested exception to
  DESIGN-SYSTEM.md.)
- [x] Move the task workspace from `/` to `/tasks` incrementally; shared top-level navigation; no
  behavior or task-data changes in the same commit.
- [x] Configure static deploy files and HTTP security headers: `wrangler.jsonc` SPA fallback,
  generated `dist/_headers` with authoritative CSP (`frame-ancestors 'none'`), HSTS, `nosniff`,
  strict referrer policy, expanded Permissions-Policy, cache headers, theme-hash verification, and
  no script `'unsafe-inline'` or `'unsafe-eval'` in production. Live host setup, previews behind
  Access, and DNS remain pending account steps.
- [ ] Harden deploy controls: branch protection, deploy from `main`, scoped token, rollback
  procedure, and preview/Access denial verified. (Pending host/GitHub account access.)
- [x] Add CI static security gates: DOM-sink ban, `dist/` external-origin scan, and CSP/theme-hash/
  header assertion; pin Actions to commit SHAs, add least-privilege `permissions`, enable
  dependency updates (including Actions), and confirm no secrets in the build.
- [ ] Add a deployed header/CSP check and basic routed smoke test, including keyboard-only landing
  navigation, confirming no task/tool library loads on `/`, and confirming unauthenticated preview
  URLs are denied. (Static bundle checks are in `scripts/check-dist.mjs`; deployed/browser checks
  and a browser test runner are not set up yet.)

**Done when:** the landing page reaches `/tasks`, direct URLs and refresh work on a phone-sized
viewport, the task tests still pass, the deployed response has the intended headers, the static
security gates pass, and no backend exists.

### Phase 2 — First tools

- [x] Merge PDF end to end: file limits, worker processing, cancellation, friendly errors,
  capability/limit notes, output validation, and download UI. (Unit-tested; real-phone/browser
  checks still pending.)
- [x] Register Merge PDF in the PDF folder so the landing page exposes it automatically; verify
  the folder opens/fans out to the tool by mouse, touch, and keyboard. (Folder cards are real
  buttons/links; browser-level verification pending.)
- [ ] Add the no-egress assertion to every tool's browser smoke test (starting with Merge PDF) so
  an unexpected network request fails the test. (Static `dist/` external-origin scan and
  self-hosted worker chunks are in place; no browser test runner yet.)
- [x] For every tool, enforce magic-byte/type validation, per-tool structural limits, worker
  timeout/termination/cancel, output validation, object URL cleanup, sanitized download filenames,
  and no filename/content diagnostics; add hostile/corrupt/oversized fixtures (SEC-13–SEC-17).
  (Merge PDF, Split PDF, and Images to PDF are covered; largest-promised-input runs on real phones
  remain pending.)
- [ ] Finish the PDF pack, adding shared helpers only when a second tool needs them. (Merge, Split,
  and Images to PDF shipped; more PDF tools deferred.)
- [ ] Add the image pack with feature detection, limit notes, and format limits. (Only Images to
  PDF ships in the PDF folder; other image tools deferred.)
- [ ] Add text/data tools as capacity allows, with input-size/depth limits, no user-supplied regex,
  prototype-pollution-safe parsing, and timed workers (SEC-15).
- [ ] If a tool previews or renders untrusted Markdown/HTML/SVG, implement SEC-02/SEC-03
  sanitizer/sandbox controls and XSS/browser tests before exposing it; never pass AI keys or
  unrelated task data to workers. (No preview/Markdown tool ships in this slice.)
- [x] Add per-tool tests for processing and limits; browser smoke tests for the first few tools
  remain pending.

**Done when:** the landing page reaches Merge PDF, each shipped tool makes no network request
while processing, does not persist user files, stays responsive, passes the quality gates and
hostile-input tests, and fails clearly on unsupported or oversized input while preserving the
selection.

### Phase 3 — Public launch readiness

- [ ] Complete ROADMAP A1 and the IndexedDB migration (item 4) before public launch; test
  migration from real existing data.
- [ ] When the PWA ships (item 5), verify prompt updates, offline behavior, SEC-18 cache rules, and
  that heavy tool chunks are not eagerly precached. It is not a launch gate. (PWA plugin was
  evaluated and uninstalled/deferred for v1.)
- [x] Harden existing task, backup, and storage inputs before public launch: byte cap before
  `JSON.parse` in backup import, validate collections/AI settings/ASCII records on read, add
  size/depth/prototype-pollution tests, validate stored AI provider/model values, and review AI
  key/storage copy and redaction (SEC-09–SEC-15).
- [ ] Complete every applicable item in section 6, including the 6.5 launch gates; verify
  production and preview headers on the real host and record accepted residual risks in section 9.
- [ ] Confirm all 6.4 gates run in CI and against production (headers/CSP, no-egress, hostile
  fixtures, preview denial, rollback drill).
- [ ] Add an external uptime check and a scheduled browser smoke test against production, with
  an alert destination you actually read.
- [ ] Turn on dependency updates (including Actions), deploy protections, rollback access, billing
  alerts, and a privacy page that matches behavior; keep build-dependency audits and lockfile
  checks green. (Dependabot config and privacy page are committed; GitHub/host settings pending.)
- [ ] Provide a feedback path (issue link plus copyable diagnostics) that never sends files or
  filenames automatically.
- [ ] Run a restricted pilot (Access) on several phones/desktops, then remove the gate if the
  site is meant to be public.

**Done when:** all 6.5 launch gates pass, migrations and backups are tested, and the launch is
either intentionally public or intentionally behind Access.

### Phase 4 — Only if justified

- [ ] Polish the landing page with pointer-lean, scroll assembly, or fan-out effects only if they
  stay within the performance budget and pass keyboard, touch, and reduced-motion checks.
- [ ] Add an isolated ephemeral converter service for a specific must-have tool only after the
  SEC-19 security review, separate origin, and launch gate.
- [ ] Add prerendered landing pages if search discovery is a priority.
- [ ] Design sync/accounts separately if cross-device data becomes required.
- [ ] Add Trusted Types or separate-origin isolation for AI/tools only if a concrete threat or
  audit finding justifies the complexity.

## 9. Remaining sign-off

- Landing page: `/` as Overclocked-styled folder-card feature launcher; the 21st.dev component
  is an interaction reference only. No Jellykit frontend, copy, assets, or code.
- First tool and next two tools: Merge PDF, then Split PDF and Images to PDF (all three shipped in
  the first PDF slice).
- Hosting choice: Cloudflare Workers Static Assets (`wrangler.jsonc` with SPA fallback);
  Cloudflare Access for previews/pilot; Netlify acceptable.
- Search discovery: not a v1 launch goal; prerendered landing pages deferred to Phase 4.
- Security review: section 6 findings and mitigations approved; no public launch until the 6.5
  launch gates pass. Accepted residual risks for pilot use: same-origin XSS exposure of local
  data/AI keys (no encryption at rest), CDN/Access request logs, AI provider data transfer when
  BYOK extraction is used, and `style-src 'unsafe-inline'` while React inline styles require it.
- Security owner for launch gates: project owner/maintainer.
- Public launch: after Phase 3; keep Access until then.
