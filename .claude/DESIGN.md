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
- Selection and the main action are a soft accent: a pale wash of the theme accent with deep accent text.
- One display heading per screen; a short type scale does the rest.
- Every screen works at half-screen split widths with the 88px icon rail.

## Colors

A short, warm-neutral ramp with one accent held back for meaning. Tokens live in `src/styles/global.css` (`:root` light, `.dark` dark) and are used only through the shadcn names (`bg-background`, `text-muted-foreground`, `text-dim`, `border-border`, `text-shu`, `border-shu`, `ring-ring`).

### Primary
- **Accent** (`--shu`; `--ring` equals it): each theme has its own. Lacquer = shu, the icon's orange (#D25837 dark / #BD4A2B light); Ink cobalt, Dusk violet, Sepia amber, Matcha leaf green, Sakura cherry pink (values in `lib/themes.js`). Used for focus rings, "you are here" pills, links, "Last read", checked boxes, switches on, slider range, text selection tint. As text it is ≥ 4.5:1 on the ground (tested).
- **On accent** (`--shu-foreground`): text and marks on a solid accent fill (checkboxes, switch thumbs, "Page n" pills): the ground or white, whichever reads better.
- **Soft accent** (`--primary` / `--primary-foreground`, user's choice 2026-12-17): the main button, the sidebar's current item and the chosen segment. A pale wash of the accent (14% over the ground in light, 20% in dark) with deep accent text (accent mixed 72% with text in light, 55% in dark), ≥ 4.5:1 (tested). Never black or bone.
- **Cream** (#F2E8DE): the letter in the mark. Lives in the icon asset only; it is not a UI token.

### Neutral
Five colours per theme version (background, surface, text, secondary text, accent); the rest is derived in `themeTokens` (OKLab mixes, output as hex). Lacquer dark values shown.
- **Ground** (`--background`, #0E0C0B / #F6F5F2) and **surface** (`--card`, #161311 / #FFFFFF): inputs, outline buttons, cards. **Popover** = text 3% over surface.
- **Raised** (`--muted`/`--accent`, text 7% over the ground): hover fills, skeletons, current shelf chip, menu highlight.
- **Seam** (`--border`, text 13%): dividers, panel and overlay borders; decorative, not relied on to find a control.
- **Field edge** (`--input`, text 50%): input, select and outline-control borders, switch off track, scrollbar thumb. ≥ 3:1 (WCAG non-text contrast).
- **Text** (`--foreground`), **Secondary** (`--muted-foreground`), **Meta** (`--dim`, secondary 88% over the ground): all ≥ 4.5:1, Meta included, in every theme and mode (tested; it used to fail in light themes).

### Semantic
- **Destructive** (#FF6B5E dark / #C42B2B light, the same in every theme, a red clearly apart from every accent): delete and remove actions only, as text or an outline, never a solid fill. Errors are written in text or secondary text with a plain sentence.

### Named Rules
**The Lining Rule.** The accent appears only for brand, selected or focused. If an element is accent-coloured and none of those three, it is wrong.
**The Three Tones Rule.** Text is text, secondary or meta. No fourth grey, no opacity-tinted text.
**The Soft Accent Rule.** "You are here" and the main action are the soft accent, never an inverted (black or bone) fill. Tooltips are the one inverted surface (text fill, ground text).
**The Measured Rule.** A built-in theme ships only if `node --test src/lib/themes.test.js` passes: every text pair 4.5:1, field edges 3:1.

## Typography

**Font loading.** Zen Kaku Gothic New is declared in `global.css` (not through @fontsource's CSS) with `ascent-override: 107.4%; descent-override: 37.4%`. Its own metrics (ascent 1160, descent 288) centre the line box 0.086em above the capitals, so every label sat about 1px low beside its icon. The overrides keep the total height and centre the box on the capitals. Keep them if the font is ever updated or replaced: re-measure, then set ascent − descent = cap height and ascent + descent = the original total.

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

### Sizes and breakpoints
The window is never narrower than 720×520 (tauri.conf), so viewport breakpoints (`sm:` = 640px) never change anything in the app. What varies is the **content width**: the window minus the sidebar (rail or expanded). Every `Screen` is a size container (`@container`), and components lay out by the width they get: `@lg` (32rem) cover beside the info, `@3xl` (48rem) full-size cover and title, screen-header meta, full-width search fields and toolbar labels, `@4xl` (56rem) one-line chapter rows. Use `@…:` variants, not `sm:`/`md:`, for anything inside a screen. Rows and setting rows wrap rather than squeeze; titles truncate before controls do.
- **Widths per screen:** Library and Browse grids use the whole content width (up to 110rem); the series page is one centred 72rem column; History is a list capped at 56rem; Settings (tab strip included) is a 48rem column. Columns start at the left gutter except the series page.
- **The chapter toolbar is full bleed** (`mx-[calc(50%-50cqw)]`, the Screen being the container) with its contents on the 72rem column.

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
- The only 2px line: the active tab underline (accent). **No progress bars anywhere** (user, 2026-12-17): progress is written as text ("n of m chapters read", "page n / total"). Form controls use **Field edge**.
- Focus is not a border: it is a 2px shu outline with 2px offset (global `:focus-visible`), or on inputs/selects/buttons a shu border plus a 3px shu ring at 25–50%.
- No one-sided accent bars on rounded boxes.

### Scrollbars
Thin, token-coloured, no arrows. `scrollbar-width: thin; scrollbar-color: var(--input) transparent` where supported (Chromium/WebView2, newer WebKit); WebKit without `scrollbar-color` gets an 8px `::-webkit-scrollbar` with a transparent track and a field-edge thumb (3:1; secondary text on hover), fully rounded, inset 2px. Horizontal tab strips hide their bar (`.no-scrollbar`). The reader hides scrollbars entirely.

## Components

Each element has one job; reuse the house component, never add a variant.

### Buttons (`ui/button`)
Bold 14px, 8px radius, `gap-2`, icons 16px. Sizes: **default** 36px (px 16), **sm** 32px (px 12), **lg** 40px (px 24), **icon** 36×36. Every variant: hover changes fill or text in 150ms; press scales to 0.98; keyboard focus = shu border + 3px ring; disabled = 50% opacity, no pointer events; loading = same button, disabled, label becomes the progress verb ("Installing…"), no spinner replacing the label.
- **Primary** (`default`): soft accent fill and text; hover deepens the wash toward the accent. The one main action of a view (Continue, Read, Add to library). One per view.
- **Outline**: raised fill + input seam, hover = hover fill. Secondary actions next to a primary.
- **Secondary**: hover-lacquer fill, hover at 80%. Rare; for a filled secondary in toolbars.
- **Ghost**: ash text, no fill; hover = hover fill + bone text. Toolbar and icon actions, row actions.
- **Destructive**: destructive text + 40% destructive outline, hover tint 10%. Remove, Delete. Never a solid red fill.
- **Link**: bone text, underline on hover (4px offset). Inline text actions.

### Inputs and selects (`ui/input`, `ui/select`)
Raised fill, input seam, 8px radius, 36px tall (32px `sm` select), 14px. Placeholder in ash. Focus = shu border + 3px shu ring at 25%. Invalid = destructive border + ring. Disabled = 50%. Search fields carry a leading 16px ash icon and their shortcut hint (⌘K).

### Switch and slider (`ui/switch`, `ui/slider`)
Switch: field-edge track off, accent track on, thumb in on-accent colour when on. Slider: raised track, accent range, accent-ringed ground thumb. Both take the focus ring.

### Overlays
Overlays escape their container (Radix portals) and close on Esc and outside click; focus returns to the trigger.
- **Dropdown and context menus** (`ui/dropdown-menu`, `ui/context-menu`): popover lacquer, seam border, 6px, `shadow-md`, 4px padding; items 14px, 4px radius, hover/keyboard-focus = hover fill; destructive items in destructive text, always last, after a separator. Every cover has the same context menu as its "…" menu.
- **Select popovers**: same skin as menus; the checked item shows a check, not a colour.
- **Dialogs** (`ui/dialog`): ground fill, seam border, 8px, 24px padding, `shadow-lg`, 50% black scrim. Only for decisions that need protected focus (confirm a destructive action, such as deleting a shelf that still holds series). Title in Section type, one sentence, actions right-aligned (outline Cancel, then the action).
- **Tooltips** (`ui/tooltip`): inverted (text fill, ground text), 6px, 12px text. Only to name icon-only controls and the collapsed rail; never for essential information.
- **In-reader panel**: the reader's settings open as a panel over the page edge, not a dialog, so the page stays visible and live.
- Enter/exit: fade + 95% zoom + 2px slide from the trigger side, base speed (200ms) and the house curve (set for every `.animate-in/out` in global.css); dialogs and sheets open at slow (300ms), close at base.

### Themes (`lib/themes.js`, `settings/ThemeSettings.jsx`)
A theme has a dark and a light version, each five colours (background, surface, text, secondary text, accent); every other token is derived in `themeTokens(colors, base)` (raised fills, seams, inputs, dim, popover via `color-mix`). Built-ins, each with its own accent: Lacquer (the lead, shu), Ink (cobalt), Dusk (violet), Sepia (amber), Matcha (green), Sakura (pink); every derived pair is tested (Measured Rule). Custom themes warn below 4.5:1 for text, secondary text and the accent. One theme is chosen (`theme_id`); Mode (System / Dark / Light) picks which version shows. Old one-base settings migrate in `migrateThemes`. Custom themes are copies ("Customise" / "New theme"), edited inline with a Dark/Light version switch, live preview and contrast warnings; the accent replaces shu in that theme. Picker cards: both versions drawn side by side, then the name (shu border + check = selected).

### Mark (`Mark` in `base/AppSidebar.jsx`)
The app icon tile (`src/assets/mark.png`, cropped from `src/assets/icon.png`), 28px in the sidebar, 44px in About. Shown as is: never recoloured, outlined or redrawn.

### UnderlineTabs (`base/UnderlineTabs.jsx`)
Text tabs over a seam; active = bone bold + 2px shu underline; inactive = ash, hover bone; counts in dim tabular 12px. Shelves, browse modes, settings sections, source lists. Scrolls sideways when narrow.

### Window chrome (`base/TopStrip.jsx`, `base/AppSidebar.jsx`, `Base.jsx`)
Built from the prototype the user approved (board "Window chrome prototype"). **The frame is one material, the page another, both frosted with glass on.**
- **Frame material** (`.chrome`): the top strip and the sidebar share it. Solid: `--chrome` (text 4% over the ground). Frosted glass (macOS, on by default, Settings → General → Appearance): the ground at 60% over the system blur (`tauri.conf` `transparent` + `windowEffects` sidebar, `macOSPrivateApi`; the window's appearance follows the app's mode via `setTheme`). The page (`.page-ground`) is the ground, solid or at 80% with glass (user: the app must look frosted, not only the sidebar). Sticky bars on the page (`.page-bar`) are solid without glass and carry no colour with it, only a 24px blur of what passes under them, so they never read as a band. Menus are glass too (popover 80% + 24px blur).
- **Top strip:** 52px across the whole window, the window's drag region. macOS window buttons 20px in and vertically centred on the strip, placed natively by `src-tauri/src/window_buttons.rs` from the real buttons' size (re-run on resize, focus, scale and theme changes; skipped in full screen). `trafficLightPosition` is not used: its y is not the buttons' top, so it can't centre them; the **sidebar toggle** at 92px (16px without window buttons: other systems, full screen), ghost 28px icon, sidebar glyph, tooltip "Hide sidebar ⌘B" / "Show sidebar ⌘B", never moves, hidden below 1024px where the rail can't expand. A **slot** (`<TopBar>` portals into it) starts 20px after the sidebar (at least after the toggle) and follows its width (240ms): the series page puts Back and its title there.
- **Sidebar:** 216px or the 88px rail (also forced below 1024px); width animates 240ms on the house curve. 16px padding; the mark row 40px (mark 28px at 14px in, wordmark beside it); items 38px, radius 9px, label 13.5px, icon 18px at 19px in, so icons sit on the rail's centre line in both widths and **nothing moves when collapsing**: labels and the wordmark only fade (150ms). Hover = raised fill + text; current = soft accent, bold. Rail items name themselves in a tooltip on the right. Settings at the foot. A hairline (`--border`, inset shadow) on its right edge. No shelves, no "…".
- **Reader** (outside the frame): its top bar starts below the window buttons (`--titlebar` 40px on macOS) and drags the window.
- `html.mac` / `html.fullscreen` (App.jsx `useTitlebar`, theme-boot.js) drive `--toggle-x`, `--toggle-end`, `--titlebar`.

### Cover card (`MangaCard`)
A button. Cover 2:3, 6px, the cover shadow; hover zooms the image to 1.03 inside its frame (300ms ease-out). **Every cover card is a poster** (direction B "Poster", see Design decisions; Library, Browse and source results alike): no caption below and no progress line. A scrim on the cover's lower part (fixed colours in both themes: rgba(8,6,5) .92 → .6 at 55% → transparent, 40px top padding) holds the title (13px bold, 2 lines, #F4EEE6) and a meta row (last chapter or "Not started"/"Local" left, read / total tabular right, 75% of the title colour). Outside Library the meta row is "🔖 In library" when it is, else nothing. Broken or missing covers show the muted block with the poster title, never a broken-image icon. Right-click menu: Details, Continue/Start, Add/Move shelf, Remove (destructive, separated).

- **Library shelves** (`base/ShelfChips.jsx`, direction A "Quiet": see Design decisions): shelves filter one grid, so they're chips, not section tabs (UnderlineTabs stays for sections: Browse modes, Settings pages). Pills, 32px, full radius, 16px both sides, 4px apart, no hairline and no underline bar. Current shelf: a soft raised fill (text 10% over the ground) and bold text. Others: ash text; hover a fainter fill (4%) and bone text. Counts: 12px tabular, ash at 80%, 8px after the label, none for 0. Drag a chip to reorder: it starts after 4px of movement (no hold; a click stays a click; open-hand cursor on hover, closed hand everywhere while dragging). The dragged chip is a glass pill following the pointer anywhere, above everything (portal; surface 55%, backdrop blur + saturation, foreground-tinted ring, deep soft shadow, scale 1.06). Its place is a dotted shu pill of the same size; near the row (32px) the chip nearest the pointer's x makes room (160ms), so the order follows the pointer without jumps at gaps. Let go near the row to place it (180ms settle), elsewhere to put it back. Continue and Favourites keep the places you give them (`library_tab_order`); shelves fill the rest in their own order, which Settings → General shows and reorders by keyboard (`lib/tabOrder.js`).

### Manga details
One scrolling page on **one uniform ground** (the app ground, solid or glass; no tinted band, no boxes, no drop shadows): a **top bar**, the **header** (Cover + Info), the **chapter list**. Content sits in one centred column (max 72rem); nothing is laid out as a table.
- **Back and title** sit in the window's top strip (Window chrome); the title fades in (200ms, 4px rise) once the page title scrolls away. Ghost "‹ Back" on the left; the series title (bold 14) fades in beside it once the page title scrolls under the bar.
- **Header:** sits straight on the ground. (The cover-tinted blurred band was removed 2026-12-17: user found the colour uneven and the band read as a shadowed card.)
- **Cover:** fixed-width 2:3 column (144px, 208px from a 48rem content width), never resized by the text beside it; a 1px hairline (text 8%), no drop shadow.
- **Info, top to bottom:** origin label (source · language as one label: 12px bold caps, ash); title (28px black, 36px from a 48rem content width, balanced); authors and artists (16, ash, deduplicated); one facts line (14, dim: status · year · n chapters · n read · updated date); actions; description clamped to 4 lines with "More"/"Less"; tags as pills (raised fill, full radius).
- **Actions** (direction A "Icon options", see Design decisions), one row at most sizes: **Continue** (the one primary, soft accent, play icon: "Continue Ch. n" / "Start reading" / "Read on official site ↗"; Continue goes to the last chapter read if unfinished, this source's copy at the saved page, else the next one); the **shelf** as a compact outline menu button ("Reading ▾": Move to shelf…, then "Remove from library", destructive, last), or "+ Add to library" when not in the library; then **icon options**, ghost icon buttons named by tooltips: favourite (heart, `aria-pressed`, fills accent with a 300ms pop; only while Settings → Favourites tab is on), migrate (⇄), open on the source's site (↗). No "…" menu. Removing a local series asks first (its files are deleted). Read progress is the facts line's "n read", not a row of its own.
- **Migrate** (`details/MigrateDialog.jsx`, `lib/migrate.js`, `hooks/useMigrate.js`): step 1 searches every other installed source for the title (editable; exact titles first, up to 4 per source; skeleton rows while searching). Step 2 compares the current source and the pick (chapter count, highest number; the target card has a shu border) and says how many read chapters exist there. "Migrate" moves the library entry in place (shelf, favourite, dates kept; last read matched by chapter number, from page 1), read marks and per-series reader choices, then opens the new page. "Just open it" opens without moving. Not offered for local series.

### Chapter list
- **Heading:** "Chapters" (20, bold) with a meta line under it: "n chapters · m read".
- **Toolbar** (direction A "Quiet pills", see Design decisions): sticky at the top of the page, 56px, `.page-bar` (solid, or blur-only over glass: nothing changes colour while scrolling); a hairline fades in under it once it sticks (`hooks/useStuck.js`). Left: the search, a soft rounded field (34px, full radius, raised fill, no border, leading 16px dim icon, "Find a chapter"; up to 20rem; number, title or group); it never moves. Right: **Sort** then **Select** as quiet pills (the shelf-chip family: 32px, full radius, secondary text, raised fill on hover). Clicking one opens it: the pill turns soft accent and reads "Done", its choices slide in to its left (200ms, 12px) after a 20px rule; one tool open at a time; Done, Esc or a click outside the list closes it. No dropdowns and no filter. Labels hide below a 48rem content width (icons stay).
- **Sort choices:** pills Number · Date · Source (Number only when chapters have numbers; no Sort for local series), the chosen one soft accent (`aria-pressed`), then a round direction icon button ("Highest first" / "Lowest first", or "Newest first" / "Oldest first", in its tooltip; the icon flips).
- **Select choices** (a contextual action bar, as in Google Photos, Gmail and Mihon): opened by Select, by clicking a row's checkbox (shown on hover or focus at the row's left edge), by ⌘/Ctrl-click or right-click → Select. "n selected" (bold) · All / All shown / Clear · Read (double check) · Unread (double check struck through), as pills with icons. While selecting every row shows its box (solid accent when checked) and the search still works: "All" adds the rows shown. Marking ends selecting. Click a row toggles it, Shift-click selects a range.
- **Rows:** no rules. Below a 56rem content width two lines: "Chapter 12" (bold, tabular) + title (ash); group · date (meta, dim). From 56rem one line in fixed columns so the width is used and rows align: number (96px), title (fills), group + "n versions ▾" pill (240px), date (112px, right-aligned; brighter, and "No date" for missing ones, while sorting by release date), status (128px, right-aligned: "Last read" / "Page n" shu pill, "Official site ↗", a dim check when read). Read rows dim. Rows are 6px-radius blocks bleeding 12px past the column, raised fill on hover and focus. Selected rows take the raised fill and a run of adjacent selected rows joins into one block (only its ends are rounded). One row per chapter; versions share it and show the preferred group's. Volume labels (12px caps, dim) between rows when the volume changes (number or source order, no filter). `content-visibility: auto`, so long lists render in full without paging.
- **Right-click** (a row, or the selection if the row is in it): Read · Mark as read/unread · Mark previous as read · Mark previous as unread · Versions ▸ · Preferred group ▸ · Select · Open on the source's site.
- **Read marks** live in `store/reads.js` (`reads.json`, every series, keyed by chapter number so all versions share one mark). A chapter is marked read when the reader reaches its last page. Library card progress reads from it.

### SettingRow and SettingsGroup (`settings/SettingRow.jsx`)
- **SettingRow:** label (bold 14) + description (meta, ash, ≤ 68ch) left, control right, seam below, at least 64px tall. Selects share one width (`CONTROL`, 192px) so controls form one column; on narrow widths the control wraps under its label, right-aligned.
- **SettingsGroup:** a Section-type title (+ optional one-line description, optional action on the right), then its rows. Rows have a seam below each one, never above the first (the tab strip or title already closes the space). 40px between groups, 12px from title to rows.
- **Settings screen:** five sections in UnderlineTabs (General, Reader, Sources, Advanced, About), one 48rem column. General = Appearance, Library, Shelves (edited in place: drag handle, click the name to rename, add at the end; row actions show on hover and keyboard focus). Sources = two pages in a Segmented control, Installed and Available, each with its own search and language filter (Available adds Show 18+ and the refresh); sources whose site answers with an HTTP error are hidden behind "Show n whose site isn't responding". Advanced = Community sources (a switch; the repo list appears only when it's on) and Reader options that apply to every series (detect reading mode, page background, dim pages, click to turn, pages to load ahead, webtoon width, space between webtoon pages). About = mark + one line + version, then Help and feedback and Project link rows (outline buttons with an external-link icon).
### Segmented (`base/Segmented.jsx`)
Two or three pages of one place (Sources: Installed / Available). Raised track with a seam, 8px radius, 36px; the chosen segment is the soft accent, others ash with hover bone; counts in tabular 12px. Not for top-level sections: those use UnderlineTabs.

### Reader
The page leads; chrome recedes. Top bar (back, series in ash, chapter in bold, page n / total in dim tabular, settings) fades in on pointer movement near the top, on focus or when paused, and fades out after 2s idle; no blur panel, a ground-to-transparent gradient behind it. No progress line (removed 2026-12-17, user): the page count in the top bar is the only progress. Click zones: left third / right third turn pages (mirrored for right-to-left), middle toggles chrome. At either end of a chapter an end panel names the next (or previous) chapter with a primary button; there is no silent jump (one more "next" press, or the button, goes on). Webtoon has only the end-of-chapter panel, inline below the last page. "Paused" = the settings panel or an end panel is open. Works at half-screen: chrome wraps nothing, the title truncates first.
- **Fit:** "Whole page" fits the page (or spread) to the window height; "Fill the width" spans the width and scrolls down. Zoom (50–200%) scales either and pans by scrolling. A spread's pages meet at the spine (right-to-left: the first page sits on the right).
- **Settings panel** (S or the bar's settings button): the Settings → Reader rows, in popover skin at the top-right edge, with a "Shortcuts ?" link; `?` opens the same panel with the shortcut list. A click on the page or Esc closes it.
- **Per series:** changes in the reader panel or by key (F, D, + / −) apply to that series only (`settings.series_reader`, keyed `source:id`); Settings → Reader holds the defaults. The panel says "For <series> only", names how the mode was picked, and offers "Reset this series".
- **Mode detection:** on the first open of a series with no mode of its own, the mode is picked once and kept: any webtoon signal (source's reading mode, or a Long Strip / Webtoon / Manhwa / Manhua tag) wins; otherwise tall first pages (median height ≥ 2.2× width) mean webtoon; otherwise the source's left/right answer or a Manga tag; otherwise the default (`src/lib/readingMode.js`).
- **Chapters and position:** chapters only on the official site are skipped when moving between chapters and in progress counts. The page is saved 1s after the last turn and on leaving; Continue reopens that chapter at that page.

## Interaction

### Motion
Motion conveys a change of place or state, nothing else. **One curve** everywhere: `cubic-bezier(0.22, 1, 0.36, 1)` (Tailwind's `ease-out` and the default transition curve are set to it; no linear or ease-in-out). **Three speeds:** quick 150ms (the default for every `transition-*`: hover/press colours, switches, checkboxes, chip reordering), base 200ms (menus, tooltips, screens, toolbar tools, sidebar width, chip drop), slow 300ms (dialogs and sheets opening, cover zoom, heart pop). Nothing else.
- **Controls:** colour/fill quick; press scale 0.98.
- **Screen change:** the incoming screen fades in and rises 6px over 200ms; the old one leaves at once. Same for details → reader and back.
- **Disclosure:** sidebar width 200ms; "More" description reveals by height 200ms.
- **Overlays:** base fade/zoom (see Overlays).
- **Reader chrome:** opacity 200ms.
- **Reduced motion:** every duration collapses to ~0 (global rule in `global.css`); state still changes, nothing travels.
- No load choreography, no staggered grids, no parallax.

### Navigation
- Sidebar = the top-level places (Library, Browse, History, Settings). Favourites is a Library tab. Details and Reader are pushed on top; Back (button, ⌘[, mouse back) returns.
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

## Design decisions

How design choices are made (user, 2026-12-17): options are drawn as a design canvas artifact in the app's own colours (dark + light, live hover and click), the user picks, then it's built exactly as drawn. Every decision gets a row here.

| Date | What | Canvas | Options | Chosen | Notes |
|---|---|---|---|---|---|
| 2026-12-17 | Library shelf chips | [Dokusho shelf chips](https://claude.ai/artifact/MVGiNS9W1zLm7uybXicWnC) | A Quiet · B Negative · C Outline · D Track | **A Quiet** | Counts as plain numbers (the circle badge read oddly); low contrast so covers stay the hero. Before the canvas: underline tabs → negative pills with circle badges, rejected after review in the app. |
| 2026-12-17 | Chapter toolbar tools | (chat brainstorm, before the canvas rule) | A all tools inline · B chip row · C fewer tools | **A**, Filter removed | Sort and Select open inline in a fixed order. |
| 2026-12-17 | Series page layout | (chat, before the canvas rule) | two panes · one scrolling page | **One scrolling page** | Later: centred 72rem column, no facts table; cover-tinted band removed (user: uniform colour, no shadowed card). |
| 2026-12-17 | Library card | [Dokusho library cards and frosted glass](https://claude.ai/artifact/PNA6v6QBhpyZrKWLwVjw6L) | A Tidy · B Poster · C Unread · D Continue | **B Poster, without the progress line** | Title and place on the cover over a scrim; then (user) the same card everywhere. |
| 2026-12-17 | Frosted glass | same canvas | A sidebar only · B whole window | **B Whole window** | Sidebar 45%, content 72% over macOS vibrancy; then (user) title bar and menus glass too; switch in Settings → General; reader solid. |
| 2026-12-17 | Themes, contrast, motion | [Dokusho themes and motion](https://claude.ai/artifact/4x6Nig5F7G9yBqbCUKneGQ) | six palettes (Lacquer, Ink, Dusk, Sepia, Matcha new, Sakura new), each its own accent; motion 150/200/300 + one curve | **As drawn** | From an audit: meta text failed in light, white on accent failed in dark, field edges 1.3:1, red ≈ shu, glass followed the system mode. |
| 2026-12-17 | Primary / selected fill | same canvas, "Light themes: instead of black" | A solid accent · B soft accent · C quiet grey | **B soft accent, every theme and mode** | User: black fills in light themes felt heavy; "always love soft accent". |
| 2026-12-17 | Chapter tools (series page) | [Dokusho series page](https://claude.ai/artifact/Cwo9eVyUuZpL2BS6BcZ8D1) | A quiet pills · B in the heading · C one soft track | **A Quiet pills** | Replaces the strip + line, boxed search, Segmented and ghost buttons. |
| 2026-12-17 | Series header actions | same canvas, board "Series header" | A icon options · B links on the source line · C option group | **A Icon options** | Continue the one primary; shelf compact; favourite/migrate/site as icon buttons; progress into the facts line; heart only with the Favourites tab on. |
| 2026-12-17 | Sidebar toggle | [Dokusho window chrome](https://claude.ai/artifact/52z1rhJZRs3uh1Wa4wvnBU), board "Sidebar toggle" | A in the title bar · B edge handle · C quiet chevron | **A In the title bar** | Replaces the "Collapse sidebar ⌘B" row. Top-bar board (A fade · B glass bar · C hide on scroll) still undecided. |
| 2026-12-17 | Window chrome rule | [Dokusho window chrome](https://claude.ai/artifact/52z1rhJZRs3uh1Wa4wvnBU), board "Window chrome prototype" | (user decision) | **Sidebar and top bar: same style and colour (one frame material); content: the solid page.** Sticky chapter tools stay. | User: bars out of sync with the window, collapsed/expanded and the collapse animation look bad, scroll not smooth. Prototype being tried before any app change. |

