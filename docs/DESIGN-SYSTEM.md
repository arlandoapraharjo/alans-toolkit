# Design System — "Quiet"

A restrained, text-first system for a local task workspace. The reference is not a dashboard;
it is a document. Structure comes from alignment, 1px borders, and whitespace — not shadows,
gradients, or color.

---

## 1. Principles

1. **Calm by subtraction.** Remove before adding. One background, one surface, one accent.
2. **Text carries the hierarchy.** Size and weight do the work; color is a last resort.
3. **Chrome recedes.** Sidebar and top bar are quieter than content: smaller type, no shadow.
4. **One accent per view.** Accent marks selection, focus, and the primary action. Nothing else.
5. **Motion explains, never decorates.** Movement only when something appears, moves, or leaves.
6. **Keyboard is a first-class pointer.** Every hover affordance has a key, and a visible focus ring.

Banned: gradients, glassmorphism, neon, glows, animated backgrounds, emoji, arbitrary corner radii,
rainbow category colors, shadows on list rows, tooltip on every icon.

---

## 2. Tokens

Defined as CSS variables in `src/index.css`, exposed to Tailwind v4 via `@theme inline`.
Components use token utilities (`bg-surface`, `text-muted`), never raw `zinc-*` scales.

```css
@theme inline {
  --color-bg:          var(--bg);
  --color-panel:       var(--panel);
  --color-surface:     var(--surface);
  --color-surface-hover: var(--surface-hover);
  --color-border:      var(--border);
  --color-border-strong: var(--border-strong);
  --color-fg:          var(--fg);
  --color-muted:       var(--muted);
  --color-subtle:      var(--subtle);
  --color-accent:      var(--accent);
  --color-accent-hover: var(--accent-hover);
  --color-accent-fg:   var(--accent-fg);
  --color-accent-strong: var(--accent-strong);
  --color-success:     var(--success);
  --color-warning:     var(--warning);
  --color-danger:      var(--danger);
  --color-danger-fg:   var(--danger-fg);
  --color-focus:       var(--focus);
}
```

### Color

Three built-in themes ship with the app, each with light and dark token sets: **Blueprint**
(default, blue neutrals with a yellow accent), **Dune** (warm sand with burnt orange), and
**Graphite** (neutral grey with teal). `:root` / `.dark` hold Blueprint; the other presets live in
`src/index.css` under `:root[data-theme='dune']` and `:root[data-theme='graphite']` (plus their
`.dark` variants). The appearance switch picks light/dark/system within every theme, and the preset
picker is available in Settings and the Sidebar footer. Browser `theme-color`, favicon, ASCII
palette defaults/swatches, and confetti colors follow the active theme (`src/lib/themes.ts` mirrors
the CSS token blocks).

In Blueprint, surfaces carry the blue identity; yellow marks selection, focus, and the primary
action. Yellow is bright in both tones, so it has two roles:
- `accent` is the **fill** (primary button, checked box, segmented thumb, logo). Its text is always
  dark `accent-fg`, never white.
- `accent-strong` is the **readable accent mark** for text, icons, outlines, selection bars, and
  progress on top of neutral surfaces. In light mode it is deep gold; in dark mode it matches the
  bright yellow accent.

| Token | Blueprint Dark | Blueprint Light | Use |
|---|---|---|---|
| `bg` | `#0b1320` | `#edf2f9` | App background, main pane |
| `panel` | `#070d17` | `#e3eaf4` | Sidebar, top bar |
| `surface` | `#111c2d` | `#f8fbff` | Composer, menus, dialogs |
| `surface-hover` | `#172538` | `#dce5f2` | Row hover, sidebar hover |
| `border` | `#22344b` | `#c0cee0` | All 1px separators |
| `border-strong` | `#4a6484` | `#71839c` | Inputs, focus-adjacent edges |
| `fg` | `#e8eff8` | `#0f1b2d` | Primary text |
| `muted` | `#a5b6cc` | `#41546d` | Secondary text, meta |
| `subtle` | `#8b9eb8` | `#526580` | Placeholders, disabled, hints |
| `accent` | `#f5d547` | `#facc15` | Yellow fill: primary button, checked box, thumb |
| `accent-hover` | `#ffe680` | `#eab308` | Hover fill |
| `accent-fg` | `#131a24` | `#0f1b2d` | Text/icon on accent fill (always dark) |
| `accent-strong` | `#f5d547` | `#7a5b00` | Readable accent: links, icons, bars, borders, progress |
| `success` | `#3fb950` | `#126b34` | "All done", import success |
| `warning` | `#fb923c` | `#a84700` | Medium priority dot, quota warning (orange, kept distinct from yellow) |
| `danger` | `#ff6b6b` | `#b4232b` | High priority, destructive actions |
| `danger-fg` | `#1a1112` | `#ffffff` | Text on danger fill |
| `focus` | `#f5d547` | `#7a5b00` | Focus ring only (2px, 2px offset) |

Rules:
- Priority is a **7px dot + text where space allows**: high = danger, medium = warning, low = subtle.
  Never three bright colors competing in a row.
- Collections carry no color. The sidebar icon is `text-subtle` at rest; the active nav pill gets
  `surface-hover`, `text-fg`, and its icon becomes the single accent mark.
- Accent is never used for decoration — only selection (active nav icon, selected task bar), focus,
  links, and the primary action; not category chips or decorative icons.
- Never use `accent` for text, icons, borders, or focus rings on a neutral surface — use
  `accent-strong`. Never use `accent-fg` on `danger` — use `danger-fg`.

### Typography

UI family: **Geist** (400 / 500 / 600 only — drop 300 and 700 from the font request).
Numeric/meta family: **Geist Mono** (400 / 500).
Reading family for note body: `ui-serif, Georgia, Cambria, "Times New Roman", serif`.

| Role | Size / line | Weight | Tracking | Token |
|---|---|---|---|---|
| Display (page title) | 20 / 28 | 600 | -0.02em | `text-xl` |
| Section title | 15 / 24 | 600 | -0.01em | `text-[15px]` |
| Body | 14 / 22 | 400 | 0 | `text-sm` |
| Body strong | 14 / 22 | 500 | 0 | `text-sm font-medium` |
| Note body | 15 / 26 | 400 serif | 0 | `font-reading` |
| Meta / label | 12 / 16 | 500 | 0.01em | `text-xs` |
| Micro (counts, kbd) | 11 / 14 | 500 mono | 0.02em | `text-[11px] font-mono` |

- Max 3 sizes visible in one region.
- Sentence case everywhere. No ALL CAPS labels; no letter-spaced section headers.
- Numbers in lists and counts use `font-mono` + `tabular-nums` so they don't jitter.

### Spacing

4px base. Allowed steps: `2, 4, 8, 12, 16, 20, 24, 32, 40, 56`.
- Row vertical padding: 8px. Sidebar item height: 30px. Top bar: 44px.
- Between sections in the main column: 32px. Between page title and list: 20px.
- No arbitrary values (`p-[13px]`) — if a value isn't on the scale, the design is wrong.

### Shape / Radius

Roundedness follows Google's Material 3 shape scale: each surface takes a step based on its size
and role instead of one universal radius. Pills are intentional for interactive controls; larger
containers step down through 16, 12, 8, and 4px.

| Utility | Token | Value | Use |
|---|---|---|---|
| `rounded-xs` | `--radius-xs` | 4px | Checkboxes, kbd, inline check rings |
| `rounded-sm` | `--radius-sm` | 8px | Small inline fields (subtask, extracted-task inputs) |
| `rounded-md` | `--radius-md` | 12px | Section cards, popover fields, notes, menu options |
| `rounded-lg` | `--radius-lg` | 16px | Composer, task rows/detail, menus, gallery cards, toasts |
| `rounded-xl` | `--radius-xl` | 28px | Dialogs, command palette, error card |
| `rounded-full` | Tailwind default | pill | Buttons, chips, search/sidebar/settings inputs, icon buttons, nav items, tags, progress |

Rules:
- **Concentric corners:** inner radius = outer radius − padding/gap. Example: a menu is
  `rounded-lg` (16px) with `p-1` (4px), so its options are `rounded-md` (12px). Segmented controls
  and their thumb are both full pills. Never nest two surfaces with the same radius.
- Dialog at 28px with `p-4` content carries 12px cards inside it.
- Checkboxes stay soft-square at 4px; do not turn selection boxes into circles.
- Material 3 Expressive adds 20/32/48px steps for larger expressive surfaces; add a token when a
  component actually needs one rather than inventing an arbitrary value.

References:
- Material Design 3 — Shape overview: https://m3.material.io/styles/shape/overview
- Material Design 3 — Corner radius scale: https://m3.material.io/styles/shape/corner-radius-scale
- 9to5Google — Material 3 Expressive rollout (pill controls and rounded containers):
  https://9to5google.com/2025/09/08/google-material-3-expressive-redesign/
- Brainy Papers — Corner radius UI design (size-based scale and concentric nesting):
  https://brainy.ink/paper/corner-radius-ui-design
- Setproduct — Material 3 Expressive guide (20/32/48px expansion):
  https://www.setproduct.com/blog/material-3-expressive-guide

### Elevation

- Default: **no shadow.** Separation by 1px `border`.
- Popover/menu: `0 8px 24px rgb(0 0 0 / 0.16)` + border.
- Dialog: `0 24px 64px rgb(0 0 0 / 0.28)` + border.
- Never combine shadow and strong border on list rows.

### Motion

| Token | Duration | Easing | Use |
|---|---|---|---|
| `fast` | 120ms | `cubic-bezier(.2,0,0,1)` | Hover, color, checkbox |
| `base` | 180ms | same | Row enter/leave, detail expand |
| `slow` | 240ms | same | Dialog, sidebar overlay |

- No spring except drag reorder settle.
- Only animate `opacity`, `transform`, `height` (detail), and color.
- Global reduced-motion: all durations → `0.01ms`, no confetti, no reorder animation.
- Never animate layout on scroll.

### Iconography

Lucide, stroke `1.75`. 16px inline, 20px in empty states, 14px inside 28px icon buttons.
Icons use `text-muted`, becoming `text-fg` on hover. Icons never carry the only meaning —
always paired with text or an `aria-label`.

---

## 3. Layout

```
┌──────────────┬──────────────────────────────────────────┐
│ Sidebar 248  │ Top bar 44                               │
│              ├──────────────────────────────────────────┤
│ Workspace    │  ← content column, max 720, gutters 32   │
│ Search       │  Page title                  count · %   │
│ ──────────   │  Composer                                │
│ Smart lists  │  ── section label ──────────────────────  │
│ Collections  │  Task rows (32–56px)                     │
│ ──────────   │                                          │
│ Theme · ⚙    │  Footer count                            │
└──────────────┴──────────────────────────────────────────┘
```

- Sidebar: fixed 248px, `bg-panel`, right border. Collapses to 0; on `<900px` it becomes an
  overlay (280px) with a scrim and a 44px menu button in the top bar.
- Main column: `max-width: 720px`, centered, horizontal gutter 32px (20px mobile).
- Top bar: sticky, `bg-panel`, bottom border, no blur. Left: breadcrumb `Collection / View`.
  Right: search field (collapses to icon on narrow), `⌘K` button.
- Page header: title + one meta line with counts, then a 3px progress bar (only on Inbox /
  collection views). No greeting, no date badge, no live dot.
- No footer credit bar. Author/repo links move to Settings → About.

---

## 4. Components

### Button
| Variant | Background | Text | Border | Use |
|---|---|---|---|---|
| Primary | `accent` | `accent-fg` | none | One per view: "Add task", "Import" |
| Secondary | `surface` | `fg` | `border` | Cancel, Export |
| Ghost | transparent | `muted` → `fg` | none | Toolbar/icon actions |
| Danger ghost | transparent | `danger` | none | Delete, Clear completed |

Sizes: `sm` 28px h / 12px pad, `md` 32px h / 12px pad. Full pill radius. Weight 500, 13px.
Disabled: opacity 50, `cursor-not-allowed`, no hover change. Loading: spinner replaces leading icon.

### IconButton
28×28 (36×36 on touch), full pill radius. Icon 14px. Ghost by default. `aria-label` required.
Hover: `surface-hover`. Active: `surface`. Focus: ring.

### SidebarItem
30px height, full pill radius, 12px horizontal pad, 10px gap. `text-sm` (13px), `text-muted`.
States: hover `surface-hover`; **active** is a `surface-hover` pill with `text-fg` and an accent
icon; count right-aligned in mono 11px `subtle`.
Section labels: 11px `subtle`, 8px top margin, no uppercase.
The sidebar is the only place counts appear twice (smart list + collection), and that is fine.

### Checkbox
16×16, radius 4, 1.5px border `border-strong`. Unchecked fill `transparent`. Hover border `muted`.
Checked: fill `accent`, `accent-fg` check, no border. Transition 120ms. The whole row is not a toggle —
only the box (and `x` when selected). Hit area padded to 28px.

### TaskRow
Layout: grip (16, visible on hover only) · checkbox · title (flex) · meta · actions (hover).
- Height 40px single-line; title truncates with ellipsis. Detail expands below.
- Hover: `surface-hover`; no border change, no lift, no shadow.
- Selected (keyboard): 2px left `accent-strong` bar + `surface-hover`.
- Completed: title `muted` + `line-through`; row stays in place; no fade-out.
- Meta right: due date (`today` in accent-strong, `overdue` in danger, else `muted`), estimate mono,
  7px priority dot. Category is **not** shown in the row when you're inside that collection;
  in Inbox it shows as plain `muted` text, not a colored chip.
- Actions: delete in the row; toggle via the checkbox; metadata and notes edit in the inline detail.
  Delete is opacity 100 on hover/focus-within and always visible on touch. The row grip starts drag
  on desktop and on touch via long-press; a drag release swallows the resulting click.

### TaskDetail (inline, not a modal)
Expands under the row, `surface` background, bottom corners 16px matching the open row, 1px
border, 12px padding, 12px gap.
Fields: one-level subtasks (checkbox, editable title, remove, add-on-Enter), note textarea
(serif 15/26, auto-grow, no visible border until focus), then a quiet chip row of custom
accessible pickers (due date popover, estimate combobox, priority/collection/repeat selects).
`Esc` collapses. No Save button — autosave + quiet "Saved" text that fades after 1.5s. Deleting
the task stays on the row, not in the detail.

### Composer
Always visible at the top of the list. A single bordered box (`surface`, `border`, 16px radius).
Row 1: `+` icon, input (`text-sm`, 44px), pill `Add` primary button on the right.
Row 2 (revealed on focus or when values exist): collection · due · estimate · priority chips.
Chips are 24px height, full pill radius, `surface` + `border-strong` at rest; the open menu marks the
selected option with an `accent-strong` check.
`⌘Enter` opens the paste-notes panel (textarea + "Extract tasks" / "Add all" preview).
No mode tabs, no "Single task vs AI" toggle.

### TextField / Select / DateInput
Height 32, full pill radius for single-line controls; note textareas are 12px (`rounded-md`).
`bg-bg`, 1px `border-strong`. Focus: border `accent-strong` + ring. Placeholder
`subtle`. Labels are 12px `muted` above the field, never floating, never placeholder-as-label.

### SearchField
Height 32, icon 14 left, `⌘K`-style `/` hint right until typed, then a clear button.
Focus expands width from 160 → 240 (no layout shift: reserve the space on desktop).

### Dialog (native `<dialog>`)
Use the platform element with `showModal()`: backdrop, Esc, focus containment, and inert
background for free. 28px radius, `surface`, 1px border, max 480px (settings) / 640px (palette).
Header: 15px/600 title, 12px muted description, 28px close IconButton.
Footer: right-aligned Secondary + Primary. Destructive confirmations replace the primary with
a danger button and require a second click; no typed confirmations.

### CommandPalette
Anchored 15% from the top, 640px max, 28px dialog radius, border, one shadow. Search input is a
full pill. Results grouped: Destinations · Actions · Tasks. Rows 36px, 12px radius, selected row
`surface-hover` + 2px `accent-strong` bar, 12px muted shortcut on the right. Empty result: one line.
Footer: 11px mono `↑↓ navigate · ↵ open · esc close`.

### Toast
Bottom-left (not center), 16px radius, `surface`, border, one shadow. 13px text + one action
(`Undo`). 6s, pauses on hover/focus. `role="status"` + `aria-live="polite"`. Max one visible;
a new toast replaces the old.

### EmptyState
Centered in the content column, 240px max, no card, no border. 20px icon `subtle`,
15px/600 title, 13px `muted` sentence, one action (primary or ghost). Three variants:
- "No tasks yet" → "Add your first task" (focus composer)
- "Nothing in {Collection}" → "Add a task to {Collection}"
- "No results for “{q}”" → "Clear search"

### Progress
3px track `border`, fill `accent-strong`, full pill radius, no animation on mount beyond a 180ms width ease.
Shown only on Inbox and collections, never on Completed/search.

### Kbd
11px mono, 4px radius (`rounded-xs`), `surface-hover`, 1px border, 2px 5px padding, `subtle` text.
Only show a shortcut when it actually exists.

### Tooltip
Use sparingly: icon-only controls and truncated titles. Delay 400ms, 11px, `surface`,
1px border, 8px radius, no arrow. Never wrap a button that already has a visible label.

---

## 5. States

| State | Rule |
|---|---|
| Hover | Background shifts one step. Never scale, lift, or glow. |
| Focus | `2px` ring in `focus`, `2px` offset, always visible — not only on some elements. |
| Active/pressed | Background one step darker; no scale bounce. |
| Selected | `surface-hover`; task rows and palette options add a 2px `accent-strong` bar, sidebar nav uses an `accent-strong` icon. Must be visible without hover. |
| Disabled | 50% opacity, no pointer events, `aria-disabled`. |
| Loading | Inline spinner + "Extracting…" text; never a full-screen overlay. |
| Error | 13px `danger` text next to the control; one sentence, what to do next. |
| Empty | See EmptyState. Never a dashed box with an icon in the middle of the page. |
| Saved | Quiet 11px `muted` "Saved" that fades after 1.5s. No toast for autosave. |

---

## 6. Accessibility contract

- Contrast: text ≥ 4.5:1, UI borders and icons ≥ 3:1 against adjacent color.
- Keyboard: full operation, logical tab order, focus trap + restore in dialogs, no traps elsewhere.
- Focus visible on every interactive element, including custom rows and the drag grip.
- Semantics: `<nav>` for the sidebar, `<main>`, `<ul>/<li>` for lists, real `<button>`,
  `<dialog>` for modals, `aria-current="page"` for the active sidebar item.
- Task list ARIA: rows are plain `<li>` items with `aria-current="true"` on the selected row.
  Do **not** wrap interactive row buttons in `role="listbox"`/`role="option"` (invalid ARIA with
  nested controls); global `j`/`k`/arrows move selection, `x`/Space toggles, `Enter` expands,
  `Backspace`/`Delete` deletes and moves focus to the next row (or previous at the end).
  Reordering is `Alt+ArrowUp/Down` on the selected row, only when sort is manual.
- Live regions: progress/count changes (`aria-live="polite"`), toasts (`role="status"`).
- Touch targets ≥ 44×44 on coarse pointers.
- Zoom to 200% supported; no `user-scalable=no`.
- `prefers-reduced-motion` respected globally.

---

## 7. Copy rules

- Buttons: verb + object ("Add task", "Clear completed", "Export JSON").
- Empty states: state + next step. No jokes, no "Oops!".
- Errors: what failed, why if known, what to do. Never show a raw provider error or a key.
- Dates: "Today", "Tomorrow", "Mon, 3 Mar". Never raw ISO in the UI.
- Estimates: `15m`, `1h`, `1h 30m`. Never `0.5h`.
- No exclamation marks. No "successfully". No emoji.

---

## 8. Definition of done (per screen)

- [ ] Uses only design tokens — zero raw `zinc-*`, zero hex in TSX.
- [ ] Keyboard reachable, visible focus, correct roles/labels.
- [ ] Hover, focus, selected, disabled, empty, and error states designed.
- [ ] Works at 320px, 768px, 1280px with no horizontal scroll.
- [ ] Reduced motion verified.
- [ ] No new dependency without a one-line justification.
