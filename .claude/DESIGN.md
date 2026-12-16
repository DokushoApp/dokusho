---
name: Dokusho
description: A desktop manga reader. Black lacquer with an orange lining.
colors:
  lacquer: "#0E0C0B"
  lacquer-raised: "#161311"
  lacquer-popover: "#1A1715"
  lacquer-hover: "#1F1B18"
  seam: "#2A2522"
  seam-input: "#342E2A"
  bone: "#EDE7DF"
  ash: "#A39B91"
  dim: "#857D75"
  shu: "#D25837"
  paper: "#F6F5F2"
  paper-raised: "#FFFFFF"
  paper-hover: "#ECE9E4"
  seam-light: "#E3DFD9"
  ink: "#171412"
  ash-light: "#69625B"
  dim-light: "#736C64"
  shu-light: "#BD4A2B"
  cream: "#F2E8DE"
  destructive: "#E8553A"
  destructive-light: "#B8341D"
typography:
  display:
    fontFamily: "Zen Kaku Gothic New, Hiragino Sans, Yu Gothic UI, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 900
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Zen Kaku Gothic New, Hiragino Sans, Yu Gothic UI, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 900
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  section:
    fontFamily: "Zen Kaku Gothic New, Hiragino Sans, Yu Gothic UI, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
  body:
    fontFamily: "Zen Kaku Gothic New, Hiragino Sans, Yu Gothic UI, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.35
  meta:
    fontFamily: "Zen Kaku Gothic New, Hiragino Sans, Yu Gothic UI, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.35
  label:
    fontFamily: "Zen Kaku Gothic New, Hiragino Sans, Yu Gothic UI, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 700
    letterSpacing: "0.14em"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
spacing:
  gutter-sm: "20px"
  gutter-md: "32px"
  gutter-lg: "44px"
  section: "24px"
  grid-x: "24px"
  grid-y: "32px"
components:
  button-primary:
    backgroundColor: "{colors.bone}"
    textColor: "{colors.lacquer}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    height: "36px"
    padding: "0 16px"
  button-outline:
    backgroundColor: "{colors.lacquer-raised}"
    textColor: "{colors.bone}"
    rounded: "{rounded.lg}"
    height: "36px"
  button-outline-hover:
    backgroundColor: "{colors.lacquer-hover}"
  button-ghost:
    textColor: "{colors.ash}"
    rounded: "{rounded.lg}"
    height: "36px"
  button-ghost-hover:
    backgroundColor: "{colors.lacquer-hover}"
    textColor: "{colors.bone}"
  button-destructive:
    textColor: "{colors.destructive}"
    rounded: "{rounded.lg}"
    height: "36px"
  button-icon:
    rounded: "{rounded.lg}"
    size: "36px"
  input:
    backgroundColor: "{colors.lacquer-raised}"
    textColor: "{colors.bone}"
    rounded: "{rounded.lg}"
    height: "36px"
  tab-active:
    textColor: "{colors.bone}"
    typography: "{typography.body}"
  nav-item-active:
    backgroundColor: "{colors.bone}"
    textColor: "{colors.lacquer}"
    rounded: "{rounded.md}"
    height: "36px"
  cover:
    rounded: "{rounded.md}"
  popover:
    backgroundColor: "{colors.lacquer-popover}"
    textColor: "{colors.bone}"
    rounded: "{rounded.md}"
  dialog:
    backgroundColor: "{colors.lacquer}"
    textColor: "{colors.bone}"
    rounded: "{rounded.lg}"
    padding: "24px"
  tooltip:
    backgroundColor: "{colors.bone}"
    textColor: "{colors.lacquer}"
    rounded: "{rounded.md}"
  mark:
    size: "28px"
---

# Design System: Dokusho

## Overview

**Creative North Star: "The Lacquer Box"**

Dokusho is a black urushi box with an orange lining. The room is one quiet, near-black ground; the manga covers carry all the colour; shu (the orange of the app icon) shows only where something is the brand, chosen or focused, like the lining you see when the lid opens. Energy comes from type, not ornament: one black-weight heading per screen, set tight, over calm medium-weight UI. The reader is the purest form of it: everything but the page fades away.

Light and dark follow the OS and share one layout; dark leads. Light is pale paper with lacquer ink, never cream. The brand is one thing everywhere: the app icon tile (cream hiragana ど on orange) is the mark, its orange is the accent, its cream is the letter. Japanese character lives in the small things: the ど mark, Zen Kaku Gothic's proportions, hairline seams instead of boxes, and space. Nothing a non-Japanese reader needs to understand is in Japanese. Rejected along the way: streaming-style grey grids with accent badges everywhere, cream-and-serif bookishness, neon-on-black, decorative patterns.

**Key Characteristics:**
- One ground per surface; panels divide with 1px seams, not shadows or tinted boxes.
- Covers are the only colour in the room and the only shadowed objects in it.
- Shu means brand / selected / focused. Nothing else is orange.
- Selection inside navigation is a negative: bone fill, lacquer text.
- One display heading per screen; a short type scale does the rest.
- Every screen works at half-screen split widths with the 60px icon rail.

## Colors

A short, warm-neutral ramp with one accent held back for meaning. Tokens live in `src/styles/global.css` (`:root` light, `.dark` dark) and are used only through the shadcn names (`bg-background`, `text-muted-foreground`, `text-dim`, `border-border`, `text-shu`, `border-shu`, `ring-ring`).

### Primary
- **Shu** (#D25837 dark, sampled from the app icon tile / #BD4A2B light, the same 12.8° hue darkened to pass 4.5:1 on paper): active tab underline, focus rings, text selection tint, "Last read", "18+". Token `--shu`; `--ring` equals it. Never decoration, never a fill behind text, never a button fill.
- **Cream** (#F2E8DE): the letter in the mark. Lives in the icon asset only; it is not a UI token.

### Neutral
- **Lacquer** (#0E0C0B): the dark ground. **Paper** (#F6F5F2) in light.
- **Raised Lacquer** (#161311): inputs, outline buttons, cards. White (#FFFFFF) in light. **Popover Lacquer** (#1A1715): menus, selects, popovers.
- **Hover Lacquer** (#1F1B18): hover fills, skeletons, secondary surfaces. #ECE9E4 in light.
- **Seam** (#2A2522 dark / #E3DFD9 light): every divider, tab baseline, panel and overlay border. **Input seam** (#342E2A / #D8D3CC): input, select and outline-control borders.
- **Bone** (#EDE7DF): primary text, the primary button fill, the active nav fill, tooltips. **Ink** (#171412) in light.
- **Ash** (#A39B91 / #69625B): secondary text, descriptions, inactive tabs and nav, ghost buttons.
- **Dim** (#857D75 / #736C64): counts, tabular numbers, "Not started", group labels. Lowest text tone; still ≥ 4.5:1 on the ground.

### Semantic
- **Destructive** (#E8553A dark / #B8341D light): delete and remove actions only, always as text or an outline, never a solid fill. Errors are written in bone or ash text with a plain sentence; red is reserved for the action that destroys.

### Named Rules
**The Lining Rule.** Shu appears only for brand, selected or focused. If an element is orange and none of those three, it is wrong.
**The Three Tones Rule.** Text is bone, ash or dim. No fourth grey, no opacity-tinted text.
**The Negative Rule.** Inside navigation (sidebar, segmented choices), "you are here" is the inverse of the room: bone fill with lacquer text in dark, ink fill with paper text in light. Tooltips use the same negative.

## Typography

**Font:** Zen Kaku Gothic New (bundled Latin subsets 400/500/700/900 via `@fontsource/zen-kaku-gothic-new`), falling back to Hiragino Sans / Yu Gothic UI / Noto Sans CJK JP for Japanese glyphs. One family for everything. `font-feature-settings: "palt"`.

### Hierarchy
- **Display** (900, 40px, 1.12, -0.025em): the one screen heading (Library, Browse, History, Settings). Class `text-display`.
- **Title** (900, 32px, 1.1, -0.02em, balanced): a series title on its details page.
- **Section** (700, 20px): in-page section headings (Chapters, Repos, empty-state titles).
- **Body** (500/700, 14px, 1.35): UI text, buttons, card titles (700, 2-line clamp at fixed height), list rows.
- **Meta** (500, 13px): count lines, descriptions, chapter labels under covers. Class `text-meta`.
- **Label** (700, 11px, +0.14em, uppercase, dim): volume guides and history day groups only. Never above a heading.
- Numbers that line up (counts, chapter numbers, page n / total, progress) use `tabular-nums`.

## Layout

- **Shell:** shadcn Sidebar, `collapsible="icon"`: 13.5rem expanded, 3.75rem rail. Expanded only when the window is ≥ 1024px and the user hasn't collapsed it (`settings.sidebar_collapsed`, ⌘B toggles); narrower windows always get the rail. No drawer mode.
- **Screen:** `Screen` wrapper: scrolls the full height; content max 110rem; gutters 20px / 32px (≥ 640) / 44px (≥ 1024); 28px top; 24px between blocks.
- **Header:** `ScreenHeader`: display heading + meta line (meta hides < 640px), tools pushed right and wrapping below when narrow.
- **Cover grid:** `gridClass` = `repeat(auto-fill, minmax(8.75rem, 1fr))`, 24px column gap, 32px row gap. Captions have fixed heights so rows share a baseline.
- **Details:** cover column fixed at its width (never resized by the text beside it); info column grows; chapter list full width below.
- **Lists** (chapters, history, settings, sources): full-width rows, 12–16px vertical padding, 1px seam between rows.
- **Measure:** descriptions cap at 68ch.
- **Breakpoints:** 640px (gutters grow, header meta and chapter dates appear), 1024px (widest gutters).

## Elevation & Depth

Flat. Depth comes from the seam and one raised step, not from shadows. Things that float above the room (menus, dialogs, tooltips) may cast; things in the room may not, except covers.

**Shadow Vocabulary:**
- `0 0 0 1px color-mix(in srgb, var(--foreground) 6%, transparent), 0 14px 26px -16px rgba(0,0,0,.7)`: covers.
- shadcn `shadow-md`: menus, selects, popovers. `shadow-lg`: dialogs.
- Dialog scrim: black at 50%. No blur.

**The Only Covers Cast Rule.** In the room, nothing but covers gets a drop shadow: no cards, no buttons, no panels, no list rows.

## Shapes

### Radius
One radius scale from `--radius` (8px): **sm 4px**, **md 6px**, **lg 8px**, **xl 12px**. Pick by object, never by taste:
- 4px (sm): tiny chips ("In library"), history thumbnails, menu items inside a popover.
- 6px (md): covers, sidebar items, popovers, menus, tooltips, tag chips.
- 8px (lg): every button, input, select, source tile, dialog.
- Full round: switch track and thumb, slider thumb only.
- The mark keeps the icon's own corner (the tile image, not a CSS radius).

### Borders
- Every border is 1px in a seam token. Panels, overlays, rows and the sidebar edge use **Seam**; form controls use **Input seam**.
- The only 2px lines: the active tab underline (shu) and progress lines (bone over seam).
- Focus is not a border: it is a 2px shu outline with 2px offset (global `:focus-visible`), or on inputs/selects/buttons a shu border plus a 3px shu ring at 25–50%.
- No one-sided accent bars on rounded boxes.

### Scrollbars
Thin, token-coloured, no arrows. `scrollbar-width: thin; scrollbar-color: var(--border) transparent` where supported (Chromium/WebView2, newer WebKit); WebKit without `scrollbar-color` gets an 8px `::-webkit-scrollbar` with a transparent track and a seam-coloured thumb (input seam on hover), fully rounded, inset 2px. Horizontal tab strips hide their bar (`.no-scrollbar`). The reader hides scrollbars entirely.

## Components

Each element has one job; reuse the house component, never add a variant.

### Buttons (`ui/button`)
Bold 14px, 8px radius, `gap-2`, icons 16px. Sizes: **default** 36px (px 16), **sm** 32px (px 12), **lg** 40px (px 24), **icon** 36×36. Every variant: hover changes fill or text in 150ms; press scales to 0.98; keyboard focus = shu border + 3px ring; disabled = 50% opacity, no pointer events; loading = same button, disabled, label becomes the progress verb ("Installing…"), no spinner replacing the label.
- **Primary** (`default`): bone fill, lacquer text, hover at 88%. The one main action of a view (Continue, Read, Add to library). One per view.
- **Outline**: raised fill + input seam, hover = hover fill. Secondary actions next to a primary.
- **Secondary**: hover-lacquer fill, hover at 80%. Rare; for a filled secondary in toolbars.
- **Ghost**: ash text, no fill; hover = hover fill + bone text. Toolbar and icon actions, row actions.
- **Destructive**: destructive text + 40% destructive outline, hover tint 10%. Remove, Delete. Never a solid red fill.
- **Link**: bone text, underline on hover (4px offset). Inline text actions.

### Inputs and selects (`ui/input`, `ui/select`)
Raised fill, input seam, 8px radius, 36px tall (32px `sm` select), 14px. Placeholder in ash. Focus = shu border + 3px shu ring at 25%. Invalid = destructive border + ring. Disabled = 50%. Search fields carry a leading 16px ash icon and their shortcut hint (⌘K).

### Switch and slider (`ui/switch`, `ui/slider`)
Switch: input-seam track off, bone track on, round thumb. Slider: hover-lacquer track, bone range, bone-ringed paper thumb. Both take the focus ring.

### Overlays
Overlays escape their container (Radix portals) and close on Esc and outside click; focus returns to the trigger.
- **Dropdown and context menus** (`ui/dropdown-menu`, `ui/context-menu`): popover lacquer, seam border, 6px, `shadow-md`, 4px padding; items 14px, 4px radius, hover/keyboard-focus = hover fill; destructive items in destructive text, always last, after a separator. Every cover has the same context menu as its "…" menu.
- **Select popovers**: same skin as menus; the checked item shows a check, not a colour.
- **Dialogs** (`ui/dialog`): ground fill, seam border, 8px, 24px padding, `shadow-lg`, 50% black scrim. Only for decisions that need protected focus (confirm a destructive action, name a new shelf). Title in Section type, one sentence, actions right-aligned (outline Cancel, then the action).
- **Tooltips** (`ui/tooltip`): the negative (bone fill, lacquer text), 6px, 12px text. Only to name icon-only controls and the collapsed rail; never for essential information.
- **In-reader panel**: the reader's settings open as a panel over the page edge, not a dialog, so the page stays visible and live.
- Enter/exit: fade + 95% zoom + 2px slide from the trigger side, 150ms (tw-animate defaults).

### Mark (`Mark` in `base/AppSidebar.jsx`)
The app icon tile (`src/assets/mark.png`, cropped from `src/assets/icon.png`), 28px in the sidebar, 44px in About. Shown as is: never recoloured, outlined or redrawn.

### UnderlineTabs (`base/UnderlineTabs.jsx`)
Text tabs over a seam; active = bone bold + 2px shu underline; inactive = ash, hover bone; counts in dim tabular 12px. Shelves, browse modes, settings sections, source lists. Scrolls sideways when narrow.

### Sidebar
36px items, 18px icon, ash text, 6px radius; hover = raised fill + bone text; **active = the negative** (bone fill, lacquer text, bold). Library expands to its shelves as a nested list (`SidebarMenuSub`: 1px seam guide on the left, 28px items, meta type); a shelf opens Library on that shelf and shows the negative when it is the current one. Settings and Collapse live at the foot. In rail mode items are icon-only with tooltips and the shelf list hides.

### Cover card (`MangaCard`)
A button. Cover 2:3, 6px, the cover shadow; hover zooms the image to 1.03 inside its frame (300ms ease-out). Library cards add a 2px progress line (bone over seam, exact read/total), a 2-line title at fixed height, and a meta row (next/last chapter bold, counts dim). Broken or missing covers show a hover-lacquer block with the title, never a broken-image icon. Right-click menu: Details, Continue/Start, Add/Move shelf, Remove (destructive, separated).

### Manga details
Three parts: **Cover** (fixed-width column, never moves), **Info** (title, author, status, tags, description clamped to 4 lines with "More"/"Less" that grows the info column downward only, actions: one primary Continue/Read + outline library button), **Chapter list**.

### Chapter row
Chapter number (bold, tabular, fixed 64px column), title (ash; dim when read), "Last read" in shu, scanlator · date (dim, hidden < 640px). Sticky dim volume label when the volume changes. The whole row is the button.

### SettingRow
Label (bold 14) + description (meta, ash) left, control right, seam below.

### Reader
The page leads; chrome recedes. Top bar (back, series in ash, chapter in bold, page n / total in dim tabular, settings) fades in on pointer movement near the top, on focus or when paused, and fades out after 2s idle; no blur panel, a ground-to-transparent gradient behind it. A 2px page-progress line sits at the bottom edge at all times. Click zones: left third / right third turn pages (mirrored for right-to-left), middle toggles chrome. At either end of a chapter an end panel names the next (or previous) chapter with a primary button; there is no silent jump (one more "next" press, or the button, goes on). Webtoon has only the end-of-chapter panel, inline below the last page. "Paused" = the settings panel or an end panel is open. Works at half-screen: chrome wraps nothing, the title truncates first.
- **Fit:** "Whole page" fits the page (or spread) to the window height; "Fill the width" spans the width and scrolls down. Zoom (50–200%) scales either and pans by scrolling. A spread's pages meet at the spine (right-to-left: the first page sits on the right).
- **Settings panel** (S or the bar's settings button): the Settings → Reader rows, in popover skin at the top-right edge, with a "Shortcuts ?" link; `?` opens the same panel with the shortcut list. A click on the page or Esc closes it.
- **Chapters and position:** chapters only on the official site are skipped when moving between chapters and in progress counts. The page is saved 1s after the last turn and on leaving; Continue reopens that chapter at that page.

## Interaction

### Motion
Motion conveys a change of place or state, nothing else. Exponential ease-out (`cubic-bezier(0.22, 1, 0.36, 1)`).
- **Controls:** colour/fill 150ms; press scale 0.98.
- **Screen change:** the incoming screen fades in and rises 6px over 200ms; the old one leaves at once. Same for details → reader and back.
- **Disclosure:** sidebar width 200ms; nested shelf list and "More" description reveal by height 200ms.
- **Overlays:** 150ms fade/zoom (see Overlays).
- **Reader chrome:** opacity 200ms.
- **Reduced motion:** every duration collapses to ~0 (global rule in `global.css`); state still changes, nothing travels.
- No load choreography, no staggered grids, no parallax.

### Navigation
- Sidebar = the top-level places (Library + shelves, Browse, History, Settings). Details and Reader are pushed on top; Back (button, ⌘[, mouse back) returns.
- Going back to Library or Browse restores its scroll position, shelf/tab and query.
- Continue always means "the saved chapter at the saved page".
- Sources are chosen inside Browse, not in the sidebar.

### States
- **Loading:** skeletons in the shape of the content (cover blocks, row bars) in hover lacquer with a pulse; never a centered spinner over content. Buttons show a progress verb.
- **Empty:** section title + one teaching sentence + at most two actions ("Install a source", "Import a folder").
- **Error:** one plain sentence naming what failed and what to do, plus a Retry button. A source error never blanks the whole screen.
- **Unavailable:** say why in words (e.g. "Chapters for this series are only on the official site") with a link out, instead of an empty list.

### Keyboard
- Global: ⌘B sidebar, ⌘K focus search (Library, Browse), Esc closes the top overlay, Tab order follows reading order, every control shows the shu focus ring.
- Reader: → / ← next / previous page (swapped in right-to-left), Space next page (Shift+Space back), ↑ / ↓ scroll in vertical mode, + / − / 0 zoom in / out / reset, F fit width / height, D one / two pages, S settings panel, ? shortcuts, Esc leaves the reader.

## Do's and Don'ts

### Do:
- **Do** use the shadcn token names (`bg-background`, `text-muted-foreground`, `text-dim`, `border-border`, `text-shu`, `border-shu`); both themes come free.
- **Do** open every top-level screen with `Screen` + `ScreenHeader`, and use `UnderlineTabs`, `gridClass`, `SettingRow` instead of new variants.
- **Do** keep empty states as a section title + one sentence that teaches + at most two actions.
- **Do** check new text colours against the ground: ≥ 4.5:1 (dim is the floor).
- **Do** make every new screen work at 720px wide with the icon rail.
- **Do** use the icon tile as the only mark, at its own colours.

### Don't:
- **Don't** use shu for anything that isn't brand, selected or focused.
- **Don't** add drop shadows, gradients, glass or tinted panels to cards or sections.
- **Don't** add a second display heading on a screen or a new font.
- **Don't** put small uppercase labels above headings.
- **Don't** use remote images or fonts directly: covers and pages go through `imageUrl()` (the `dokusho-img://` proxy); fonts are bundled.
- **Don't** add settings that nothing reads; remove an option when its feature goes.
- **Don't** open a dialog for anything a menu, panel or inline control can do.
