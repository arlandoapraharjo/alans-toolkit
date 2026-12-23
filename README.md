# Overclocked To-Do List

[![React Version](https://img.shields.io/badge/React-19-blue?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7%2B-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.2%2B-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Motion](https://img.shields.io/badge/Motion-v12-black?logo=framer&logoColor=white)](https://motion.dev/)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

An overengineered management dashboard to meet my needs because I don't find any suitable replacement app for it.

A quiet, local task workspace: one sidebar, one list, and a note attached to every task. **Brain Dump** extracts discrete tasks, assigns collections, sets durations, due dates, and prioritizes by urgency from unstructured text.

---

## Key Features

- **Single Task Surface:**
  - One vertical list with drag-and-drop reordering (desktop grip, touch long-press or swipe-to-delete), inline notes, subtasks, custom chip pickers, keyboard selection (`j`/`k`, `x`, `Enter`, `⌫`), and undo for destructive actions.
  - Smart lists (Inbox, Today, Upcoming, All, Completed) plus custom collections with editable icons, due-date grouping, sort modes (manual, due date, priority, created), quick-add tokens (`tomorrow`, `fri`, `30m`, `#work`, `!high`, recurrence), and live counts with an estimated-time remaining readout.
  - Subtasks, recurring tasks (daily, weekly, weekdays, monthly), and a loadable sample set.
- **AI Brain Dump Engine:**
  - Extracts discrete tasks, auto-assigns collections (including custom collections), sets durations and due dates, and prioritizes by urgency from unstructured text.
  - Editable preview before adding, structured provider output, cancellation/timeout, and clear failure notices.
  - Supports direct client-side browser connections to Google Gemini, OpenAI, and Anthropic Claude, plus an offline heuristic fallback requiring zero API keys. If a provider request fails, the app shows the status and falls back to the offline parser.
- **Theme & Motion:**
  - Dark, light, and system appearance across three built-in themes (Blueprint, Dune, Graphite), selectable in Settings and the sidebar. Tokens apply before first paint; ASCII, confetti, favicon, and browser chrome follow the active preset. Theme and view switches use ink/directional transitions where supported, with reduced-motion respected.
  - Optional ASCII backdrop gallery with built-in presets and local GIF/video/image/text imports, plus a toggleable pixel-burst effect.
- **Command Palette (`⌘K` / `Ctrl+K`):**
  - Spotlight-style keyboard navigation for rapid task search, navigation, batch actions, and configuration.
- **Client-Side Privacy First:**
  - Direct browser-to-provider API calls. No intermediary proxy or logging servers storing your tasks or keys.
  - Flexible key persistence: keep keys in memory for the active session or save them locally with XOR obfuscation (not encryption) and a one-click panic wipe.

---

## Security & Architecture Principles

Designed with client-side zero-trust security and defense-in-depth:

- **Direct API Authentication:**
  - Direct client requests to official endpoints (`Google AI Studio`, `OpenAI`, `Anthropic`).
  - Gemini API keys are sent via the `x-goog-api-key` HTTP header rather than URL query parameters to avoid exposure in proxy logs and browser history.
  - Imported ASCII media (GIF/video/image/text) is decoded locally into bounded text frames and rendered to a canvas; nothing is uploaded.
- **Prompt Injection Defense & Structural Bounding:**
  - Raw inputs are bounded inside `<untrusted_user_input>` XML tags with explicit defensive system prompts prohibiting role overrides or instruction hijacking.
  - Strict input limits: 4,000-character payload cap, control character stripping, and bidirectional Unicode override neutralization.
- **Output Sanitization & Anti-XSS:**
  - AI-returned titles, estimated times, and categories have HTML tags stripped before entering state; control characters and bidi overrides are stripped on every path. React escapes all rendered text.
- **Credential Storage Policies:**
  - **Session Only (Default):** Stores keys in memory / `sessionStorage`, auto-purged on tab close.
  - **Remember on Device:** Stores keys XOR-obfuscated in local storage, which only prevents plain-text discovery during casual storage inspection. This is obfuscation, not encryption: anyone with access to the browser profile can recover the key.
  - **Instant Zeroing:** One-click panic button to immediately wipe all credentials across both storage tiers.
- **Strict Content Security Policy (CSP) & Host Headers:**
  - `connect-src` restricted to `self` and official AI provider endpoints (`generativelanguage.googleapis.com`, `api.openai.com`, `api.anthropic.com`), with `script-src` locked to `'self'` plus the SHA-256 hash of the pre-paint theme script.
  - `Referrer-Policy` (`strict-origin-when-cross-origin`) and `rel="noopener noreferrer"` on external links; HTTP-only headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Permissions-Policy`) are provided in `public/_headers` for static hosts (Netlify/Cloudflare Pages) rather than ineffective `<meta>` tags.

---

## Project Structure

```text
├── index.html                  # Strict CSP (SHA-256 hashed theme script) & meta tags
├── public/_headers             # Host-enforced HTTP security headers (nosniff, X-Frame-Options)
├── .github/workflows/ci.yml    # CI: audit, lint, typecheck, coverage, TZ=America/New_York, build
├── docs/                       # ROADMAP, DESIGN-SYSTEM, SECURITY, AGENTS, archive/ (completed plans)
├── src/
│   ├── components/
│   │   ├── ascii/                   # AsciiCanvas, AsciiGalleryDialog
│   │   ├── shell/                   # Sidebar, TopBar, PageHeader
│   │   ├── task/                    # Composer, TaskList, TaskRow, TaskDetail
│   │   ├── ui/                      # ChipSelect, DatePicker, Dialog, ErrorBoundary, EstimateCombobox, PixelClickOverlay, RollingNumber, Segmented, Toast, usePopover
│   │   ├── CommandPalette.tsx       # Global ⌘K spotlight interface
│   │   └── SettingsDialog.tsx       # Workspace / AI tabs: theme, pixel effects, credentials, import/export, danger zone
│   ├── hooks/
│   │   ├── useCollections.ts        # Custom collections, cross-tab sync, storage error surfacing
│   │   ├── useDragClickGuard.ts     # Swallow the click that follows a drag release
│   │   ├── useToday.ts              # Midnight rollover & tab-wake date tracking
│   │   └── useTodos.ts              # Task state, v1→v2 migration, recurrence, undo, reordering
│   ├── lib/
│   │   ├── asciiGallery.ts          # Built-in ASCII presets and appearance resolution
│   │   ├── asciiImport.ts           # Local GIF/video/image/text → bounded ASCII frames
│   │   ├── asciiStorage.ts          # ASCII settings (localStorage) & imports (IndexedDB)
│   │   ├── backup.ts                # JSON export / validated import
│   │   ├── collectionIcons.ts       # Collection icon list and suggestions
│   │   ├── date.ts                  # Timezone-safe due-date formatting, recurrence & relative dates
│   │   ├── duration.ts              # Estimate parsing & summing (including decimals)
│   │   ├── nav.ts                   # Smart lists, collections, sorting, grouping, counts
│   │   ├── pixelBurst.ts            # Optional pixel-burst event helpers
│   │   ├── quickAdd.ts              # Inline #collection, !priority, !recurrence, duration & date tokens
│   │   ├── tasks.ts                 # Defaults, normalizeTodo (with subtasks & recurrence)
│   │   ├── themeTransition.ts       # Ink theme transition
│   │   ├── viewTransition.ts        # Directional view transitions
│   │   └── utils.ts                 # cn() class merge
│   ├── services/
│   │   ├── aiParser.ts              # Multi-provider structured extractor with prompt injection defense
│   │   └── aiSettings.ts            # Credential storage, UTF-8 XOR obfuscation (fail-closed)
│   ├── types/
│   │   ├── ascii.ts                 # ASCII presets, settings, imported items
│   │   └── todo.ts                  # Domain models (Todo, Subtask, RecurrenceRule, CollectionItem, View)
│   ├── index.css                    # Tailwind v4 design tokens, dark/light themes, motion styles
│   └── main.tsx                     # React 19 entrypoint wrapped in ErrorBoundary
├── LICENSE                     # MIT
└── .gitignore                  # Production Git exclusions (.env, node_modules, dist)
```

---

## Getting Started

### Prerequisites

- **Node.js 20.0.0 or higher** (required by Tailwind CSS v4 and its native engine)
- npm, pnpm, or yarn

<details>
<summary><strong>Installing or Updating Node.js (Click to expand)</strong></summary>

Verify your current version:
```bash
node -v   # Must output v20.0.0 or higher
```

If you need to install or upgrade Node.js:
- **Official Installer (All Platforms)**: Download the latest LTS from [nodejs.org](https://nodejs.org/).
- **Windows (`winget`)**:
  ```powershell
  winget install OpenJS.NodeJS.LTS
  ```
- **macOS (`brew`)**:
  ```bash
  brew install node@22
  ```
- **Linux (Ubuntu/Debian via NodeSource)**:
  ```bash
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt install -y nodejs
  ```
- **Using a Version Manager (`nvm` / `fnm`)**:
  ```bash
  nvm install 22 && nvm use 22
  # or: fnm install 22 && fnm use 22
  ```

</details>

### 1. Clone & Install

```bash
# Clone the repository
git clone https://github.com/arlandoapraharjo/overclocked-todo-lists.git
cd overclocked-todo-lists

# Install dependencies
npm install
```

Platform-specific native compiler binaries (`@tailwindcss/oxide`, `lightningcss`) are listed as
`optionalDependencies` so npm installs the matching one automatically — there is no postinstall
script.

### 2. Configure AI Keys (Optional)

No environment variables are used. API keys are entered in the in-app **Settings** dialog
(`⌘K` → `Settings`, the gear in the sidebar, or "AI settings" in the composer's Paste-notes panel).
Keys stay in the browser and are never compiled into the bundle.

### 3. Run Development Server

```bash
npm run dev
# or: npm start
```

Visit `http://localhost:5173` in your browser.

### 4. Build for Production

```bash
npm run build
```

The optimized static production bundle will be generated in `dist/`.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `⌘K` / `Ctrl+K` | Open the Command Palette |
| `n` | Focus the new-task composer |
| `/` | Focus search |
| `j` / `k` or `↓` / `↑` | Move through the task list |
| `x` / `Space` | Toggle the selected task |
| `Enter` | Open / close the selected task's detail |
| `⌫` / `Delete` | Delete the selected task (with undo) |
| `⌘Z` / `Ctrl+Z` | Undo the last delete, clear, or import |
| `⌘Enter` / `Ctrl+Enter` | Run AI task extraction from pasted notes |
| `Esc` | Close dialogs, search, or the detail panel |

---

## Design References & Acknowledgments

- Interactive drag-and-drop primitives inspired by [@0xUrvish](https://21st.dev/@0xUrvish) and [@ddoemonn](https://21st.dev/@ddoemonn).
- Vanishing task micro-interactions inspired by [@uniquesonu](https://21st.dev/@uniquesonu).

---

## Author & License

- Built by **[arlandoapraharjo](https://github.com/arlandoapraharjo)**
- Repository: **[overclocked-todo-lists](https://github.com/arlandoapraharjo/overclocked-todo-lists)**
- Distributed under the [MIT License](LICENSE).
