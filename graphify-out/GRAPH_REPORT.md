# Graph Report - .  (2026-12-15)

## Corpus Check
- Corpus is ~30,359 words - fits in a single context window. You may not need a graph.

## Summary
- 350 nodes · 715 edges · 22 communities (21 shown, 1 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 9 edges (avg confidence: 0.76)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Task Composer and Quick Add
- Dev Tooling and Test Dependencies
- UI Runtime Dependencies
- App Shell and State Hooks
- Command Palette and Navigation
- Task Row and Pickers
- Settings and Backup Storage
- TypeScript Compiler Config
- Product Specs and Design System
- Native CSS Build Bindings
- AI Parser and Security
- Prettier Formatting Config
- Platform Bindings Installer
- AI Security Architecture
- Root HTML Entry

## God Nodes (most connected - your core abstractions)
1. `Todo` - 25 edges
2. `cn()` - 19 edges
3. `Category` - 17 edges
4. `compilerOptions` - 16 edges
5. `addDaysISO()` - 15 edges
6. `todayISO()` - 15 edges
7. `parseTasksFromText()` - 12 edges
8. `Priority` - 12 edges
9. `scripts` - 11 edges
10. `App()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `CI Verification Workflow` --implements--> `Agent Execution Guide`  [INFERRED]
  .github/workflows/ci.yml → docs/AGENTS.md
- `Pre-Paint Theme Script` --implements--> `Obsidian-Clean Task Workspace PRD`  [INFERRED]
  index.html → docs/PRD.md
- `Overclocked To-Do List` --references--> `Strict Content Security Policy`  [EXTRACTED]
  README.md → index.html
- `SettingsDialogProps` --references--> `Todo`  [EXTRACTED]
  src/components/SettingsDialog.tsx → src/types/todo.ts
- `PageHeaderProps` --references--> `SortMode`  [EXTRACTED]
  src/components/shell/PageHeader.tsx → src/lib/nav.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Client-Side Zero-Trust Security Architecture** — index_csp_policy, readme_prompt_injection_defense, readme_credential_storage_policy, readme_brain_dump_engine [EXTRACTED 1.00]
- **Quiet Local-First Workspace Architecture** — docs_prd_workspace_prd, docs_design_system_quiet, docs_refactor_plan_phased_plan, docs_agents_agent_execution_guide [EXTRACTED 1.00]
- **Phase 5 Next-Release Architecture** — docs_roadmap_custom_collections, docs_roadmap_subtasks, docs_roadmap_recurring_tasks, docs_roadmap_indexeddb_storage, docs_roadmap_pwa_offline [EXTRACTED 1.00]

## Communities (22 total, 1 thin omitted)

### Community 0 - "Task Composer and Quick Add"
Cohesion: 0.10
Nodes (34): SidebarProps, Composer(), ComposerProps, PreviewRow, PRIORITIES, PRIORITY_DOT, PRIORITY_OPTIONS, RECURRENCE_OPTIONS (+26 more)

### Community 1 - "Dev Tooling and Test Dependencies"
Cohesion: 0.05
Nodes (41): eslint, @eslint/js, eslint-plugin-jsx-a11y, eslint-plugin-react-hooks, globals, jsdom, devDependencies, eslint (+33 more)

### Community 2 - "UI Runtime Dependencies"
Cohesion: 0.06
Nodes (34): clsx, @fontsource-variable/geist, @fontsource-variable/geist-mono, lucide-react, motion, dependencies, clsx, @fontsource-variable/geist (+26 more)

### Community 3 - "App Shell and State Hooks"
Cohesion: 0.13
Nodes (22): App(), CommandPaletteProps, TopBar(), TopBarProps, TaskList(), TaskListProps, Toast(), ToastProps (+14 more)

### Community 4 - "Command Palette and Navigation"
Cohesion: 0.10
Nodes (23): CATEGORY_ICONS, CommandPalette(), Item, SMART, PageHeader(), PageHeaderProps, SORT_OPTIONS, COLLECTION_ICONS (+15 more)

### Community 5 - "Task Row and Pickers"
Cohesion: 0.14
Nodes (22): PRIORITY_DOT, TaskRow(), TaskRowProps, DatePicker(), DatePickerProps, loadTodos(), readArray(), sampleTodos() (+14 more)

### Community 6 - "Settings and Backup Storage"
Cohesion: 0.18
Nodes (18): PROVIDERS, SettingsDialog(), SettingsDialogProps, SettingsTab, STORAGE_MODES, sampleTodos, exportTodos(), parseBackup() (+10 more)

### Community 7 - "TypeScript Compiler Config"
Cohesion: 0.09
Nodes (21): DOM, DOM.Iterable, ES2020, src, compilerOptions, isolatedModules, jsx, lib (+13 more)

### Community 8 - "Product Specs and Design System"
Cohesion: 0.12
Nodes (21): Agent Execution Guide, Accessibility Contract, Quiet Design System, Single Task Surface Components, Design Tokens, Smart Lists and Collections, Storage Migration v1 to v2, Todo Data Model (+13 more)

### Community 9 - "Native CSS Build Bindings"
Cohesion: 0.10
Nodes (21): lightningcss-darwin-arm64, lightningcss-darwin-x64, lightningcss-linux-arm64-gnu, lightningcss-linux-x64-gnu, lightningcss-win32-x64-msvc, optionalDependencies, lightningcss-darwin-arm64, lightningcss-darwin-x64 (+13 more)

### Community 10 - "AI Parser and Security"
Cohesion: 0.25
Nodes (17): buildGeminiSchema(), buildJsonSchema(), buildSystemPrompt(), formatAIWarning(), maskSensitiveInfo(), ParseResult, parseTasksFromText(), parseWithClaude() (+9 more)

### Community 11 - "Prettier Formatting Config"
Cohesion: 0.33
Nodes (5): arrowParens, printWidth, semi, singleQuote, trailingComma

### Community 12 - "Platform Bindings Installer"
Cohesion: 0.40
Nodes (3): { execSync }, lightningMap, oxideMap

### Community 13 - "AI Security Architecture"
Cohesion: 0.67
Nodes (3): AI Brain Dump Engine, Credential Storage Policy, Prompt Injection Defense

## Knowledge Gaps
- **125 isolated node(s):** `semi`, `singleQuote`, `printWidth`, `trailingComma`, `arrowParens` (+120 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `devDependencies` connect `Dev Tooling and Test Dependencies` to `UI Runtime Dependencies`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **Why does `optionalDependencies` connect `Native CSS Build Bindings` to `UI Runtime Dependencies`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Why does `Todo` connect `App Shell and State Hooks` to `Task Composer and Quick Add`, `Command Palette and Navigation`, `Task Row and Pickers`, `Settings and Backup Storage`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **What connects `semi`, `singleQuote`, `printWidth` to the rest of the system?**
  _125 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Task Composer and Quick Add` be split into smaller, more focused modules?**
  _Cohesion score 0.10253699788583509 - nodes in this community are weakly interconnected._
- **Should `Dev Tooling and Test Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.04878048780487805 - nodes in this community are weakly interconnected._
- **Should `UI Runtime Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.05714285714285714 - nodes in this community are weakly interconnected._