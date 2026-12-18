---
name: Dokusho
description: A desktop manga reader. Black lacquer with an orange lining.
colors:
  lacquer: "#0E0C0B"
  lacquer-raised: "#161311"
  lacquer-popover: "#1B1816"
  lacquer-hover: "#1A1816"
  seam: "#252321"
  field-edge: "#736F6B"
  bone: "#EDE7DF"
  ash: "#A39B91"
  dim: "#8F887F"
  shu: "#D25837"
  shu-soft: "#301B15"
  shu-soft-text: "#E39B84"
  paper: "#F6F5F2"
  paper-raised: "#FFFFFF"
  paper-hover: "#E4E3E0"
  seam-light: "#D5D4D1"
  field-edge-light: "#7D7A78"
  ink: "#171412"
  ash-light: "#5F5851"
  dim-light: "#706963"
  shu-light: "#BD4A2B"
  shu-soft-light: "#F1DDD6"
  shu-soft-text-light: "#8B3C26"
  cream: "#F2E8DE"
  destructive: "#FF6B5E"
  destructive-light: "#C42B2B"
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
    backgroundColor: "{colors.shu-soft}"
    textColor: "{colors.shu-soft-text}"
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
    backgroundColor: "{colors.shu-soft}"
    textColor: "{colors.shu-soft-text}"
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
- **Body** (500/700, 15px `text-sm`, 1.35): UI text, buttons, list rows. Card titles 15px 700, 2-line clamp. `text-base` = 17px, `text-xs` = 13px (the whole scale moved up one step on 2026-12-18, user: text too small).
- **Meta** (500, 14px): count lines, descriptions, chapter labels under covers. Class `text-meta`.
- **Label** (700, 13px `text-xs`, +0.14em, uppercase, dim): volume guides and history day groups only. Never above a heading.
- Numbers that line up (counts, chapter numbers, page n / total, progress) use `tabular-nums`.

## Layout

- **Shell:** shadcn Sidebar, `collapsible="icon"`: 13.5rem expanded, 3.75rem rail. Expanded only when the window is ≥ 1024px and the user hasn't collapsed it (`settings.sidebar_collapsed`, ⌘B toggles); narrower windows always get the rail. No drawer mode.
- **Screen:** `Screen` wrapper: scrolls the full height; content max 110rem; gutters 20px / 32px (≥ 640) / 44px (≥ 1024); 28px top; 24px between blocks.
- **Header:** `ScreenHeader`: display heading + meta line (meta hides < 640px), tools pushed right and wrapping below when narrow.
- **Cover grid:** `useGridClass` = `repeat(auto-fill, minmax(clamp(min, cqw, max), 1fr))` per cover size: Small 8–10.5rem (11cqw), Medium 10–13rem (14cqw), Large 12.5–16rem (17cqw); cards grow on wide windows instead of multiplying (user 2026-12-18: cards looked small); 24px column gap (16px Small), 32px row gap. Captions have fixed heights so rows share a baseline.
- **Details:** cover column fixed at its width (never resized by the text beside it); info column grows; chapter list full width below.
- **Lists** (chapters, history, settings, sources): full-width rows, 12–16px vertical padding, 1px seam between rows.
- **Measure:** descriptions cap at 68ch.
- **Breakpoints:** by content width, not the window: see Sizes and breakpoints.

### Sizes and breakpoints
The window is never narrower than 720×520 (tauri.conf), so viewport breakpoints (`sm:` = 640px) never change anything in the app. What varies is the **content width**: the window minus the sidebar (rail or expanded). Every `Screen` is a size container (`@container`), and components lay out by the width they get: `@lg` (32rem) cover beside the info, `@3xl` (48rem) full-size cover and title, screen-header meta, full-width search fields and toolbar labels, `@4xl` (56rem) one-line chapter rows. Use `@…:` variants, not `sm:`/`md:`, for anything inside a screen. Rows and setting rows wrap rather than squeeze; titles truncate before controls do.
- **Widths per screen:** Library and Browse grids use the whole content width (up to 110rem); the series page is one centred 72rem column; History and Settings (tool rows included) are one centred column that grows with the window: `clamp(56rem, 80cqw, 72rem)`, the full content width when narrower (user 2026-12-18: no lonely column with an empty band on wide windows). Every screen is checked at four window widths: full, 75%, half and the 720px minimum.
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
- 4px (sm): tiny chips ("In library"), checkboxes, menu items inside a popover.
- 6px (md): covers and their small thumbnails (History, Migrate, Read with: same 1px hairline as cover cards; user 2026-12-18), sidebar items, popovers, menus, tooltips, tag chips.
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
A button. Cover 2:3, 6px, the cover shadow; hover zooms the image to 1.03 inside its frame (300ms ease-out). The card fills its grid cell (`w-full`: a button would otherwise take the image's own width). A cover fades in when it has loaded (300ms, none with Reduce Motion), so cached and fetched covers arrive alike. **Every cover card is a poster** (direction B "Poster", see Design decisions; Library, Browse and source results alike): no caption below and no progress line. A scrim on the cover's lower part (fixed colours in both themes: rgba(8,6,5) .92 → .6 at 55% → transparent, 40px top padding) holds the title (13px bold, 2 lines, #F4EEE6) and a meta row (last chapter or "Not started"/"Local" left, read / total tabular right, 75% of the title colour). Outside Library the meta row is "🔖 In library" when it is, else nothing. Broken or missing covers show the muted block with the poster title, never a broken-image icon. Right-click menu: Details, Continue/Start, Add/Move shelf, Remove (destructive, separated).

- **Library shelves** (`base/ShelfChips.jsx`, direction A "Quiet": see Design decisions): shelves filter one grid, so they're chips, not section tabs (UnderlineTabs stays for sections: Browse modes, Settings pages). Pills, 32px, full radius, 16px both sides, 4px apart, no hairline and no underline bar. Current shelf: a soft raised fill (text 10% over the ground) and bold text. Others: ash text; hover a fainter fill (4%) and bone text. Counts: 12px tabular, ash at 80%, 8px after the label, none for 0. Drag a chip to reorder: it starts after 4px of movement (no hold; a click stays a click; open-hand cursor on hover, closed hand everywhere while dragging). The dragged chip is a glass pill following the pointer anywhere, above everything (portal; surface 55%, backdrop blur + saturation, foreground-tinted ring, deep soft shadow, scale 1.06). Its place is a dotted shu pill of the same size; near the row (32px) the chip nearest the pointer's x makes room (160ms), so the order follows the pointer without jumps at gaps. Let go near the row to place it (180ms settle), elsewhere to put it back. Continue and Favourites keep the places you give them (`library_tab_order`); shelves fill the rest in their own order, which Settings → General shows and reorders by keyboard (`lib/tabOrder.js`).

### Manga details
One scrolling page on **one uniform ground** (the app ground, solid or glass; no tinted band, no boxes, no drop shadows): a **top bar**, the **header** (Cover + Info), the **chapter list**. Content sits in one centred column (max 72rem); nothing is laid out as a table.
- **Back and title** sit in the window's top strip (Window chrome); the title fades in (200ms, 4px rise) once the page title scrolls away. Ghost "‹ Back" on the left; the series title (bold 14) fades in beside it once the page title scrolls under the bar.
- **Header:** sits straight on the ground. (The cover-tinted blurred band was removed 2026-12-17: user found the colour uneven and the band read as a shadowed card.)
- **Cover:** fixed-width 2:3 column (144px, 208px from a 48rem content width), never resized by the text beside it; a 1px hairline (text 8%), no drop shadow.
- **Info, top to bottom:** origin label (source · language as one label: 12px bold caps, ash); title (28px black, 36px from a 48rem content width, balanced); authors and artists (16, ash, deduplicated); one facts line (14, dim: status · year · n chapters · n read · updated date); actions; description clamped to 4 lines with "More"/"Less"; tags as pills (raised fill, full radius).
- **Actions** (direction A "Icon options", see Design decisions), one row at most sizes: **Continue** (the one primary, soft accent, play icon: "Continue Ch. n" / "Start reading" / "Read on official site ↗"; Continue goes to the last chapter read if unfinished, this source's copy at the saved page, else the next one); the **shelf** as a compact outline menu button ("Reading ▾": Move to shelf…, then "Remove from library", destructive, last), or "+ Add to library" when not in the library; then **icon options**, ghost icon buttons named by tooltips: favourite (heart, `aria-pressed`, fills accent with a 300ms pop; only while Settings → Favourites tab is on), migrate (⇄), open on the source's site (↗). No "…" menu. Removing a local series asks first (its files are deleted). Read progress is the facts line's "n read", not a row of its own.
- **Migrate** (`details/MigrateDialog.jsx`, `lib/migrate.js`, `hooks/useMigrate.js`): step 1 searches every other installed source for the title (editable; exact titles first, up to 4 per source; skeleton rows while searching). Step 2 compares the current source and the pick (chapter count, highest number; the target card has a shu border) and says how many read chapters exist there. "Migrate" moves the library entry in place (shelf, favourite, dates kept; last read matched by chapter number, from page 1), read marks and per-series reader choices, then opens the new page. "Just open it" opens without moving. Not offered for local series.

- **Info page** (`screens/SeriesInfo.jsx`, route `/info`; direction C "Availability column" on full width, falling back to A "Where to read" when narrow: see Design decisions). Full content width, one CSS grid: from a 64rem content width the **Where to read** column (20rem, hairline on its left) sits on the right beside header, stats and chapters; below that it follows the header. Header = cover, title, authors, status · year, one primary, description, tag pills; **no database names here** (user: the databases only describe and track; the manga leads). Primary: in the library → Continue / Start reading (opens the series page); else a copy found → "+ Add from <source>"; while checking → disabled "Checking your sources…"; nothing → outline "Search another title". **Where to read** (`store/where.js`, checked on open, ahead of any queued checks, session cache): Your library (shelf · source), This computer (an imported folder with the title), a rule, then one row per installed source: ✓ accent + "Same title" or the source's title / — Not found / ⚠ Didn't answer / spinner Checking…; a found row shows its chapters below when clicked (current row = raised fill) and has a ghost "+ Add"; under the list "Search another title" (`browse/ReadWithDialog.jsx`) and "Check again". **Stats**: the database's figures as numbers over dim labels (Score /10, Rank, Readers, Favourites, Chapters, Volumes, In your sources), no boxes or bars; the databases follow as quiet dim "AniList ↗" text links. **Chapters**: the shown copy's full chapter list (`details/SourceChapters.jsx` → ChapterList: reads, last read, downloads, reader), else skeleton rows while checking, else "No chapters yet". Add = default shelf + remembered in explore.json `links` + Kitsu/MangaUpdates tracker links. Matching (`lib/titles.js`, `lib/otherSources.js`): each source tries every title (as written, then cleaned of punctuation, then cut at a subtitle) until one matches; a result matches when its title equals or contains (whole words, 4+ letters) any of the series' titles.

### Chapter list
- **Downloads:** select → Download (pill), or right-click → Download / Cancel download / Remove download. A quiet mark sits left of the read tick: ↓ downloaded, "Queued", "12/40" while it runs, "Download failed" (reason in a tooltip). Nothing else announces downloads.
- **Heading:** "Chapters" (20, bold) with a meta line under it: "n chapters · m read".
- **Toolbar** (direction A "Quiet pills", see Design decisions): sticky at the top of the page, 56px, `.page-bar` (solid, or blur-only over glass: nothing changes colour while scrolling); a hairline fades in under it once it sticks (`base/StickyBar.jsx`, see Interaction → Scrolling). Left: the search, a soft rounded field (34px, full radius, raised fill, no border, leading 16px dim icon, "Find a chapter"; up to 20rem; number, title or group); it never moves. Right: **Sort** then **Select** as quiet pills (the shelf-chip family: 32px, full radius, secondary text, raised fill on hover). Clicking one opens it: the pill turns soft accent and reads "Done", its choices slide in to its left (200ms, 12px) after a 20px rule; one tool open at a time; Done, Esc or a click outside the list closes it. No dropdowns and no filter. Labels hide below a 48rem content width (icons stay).
- **Sort choices:** pills Number · Date · Source (Number only when chapters have numbers; no Sort for local series), the chosen one soft accent (`aria-pressed`), then a round direction icon button ("Highest first" / "Lowest first", or "Newest first" / "Oldest first", in its tooltip; the icon flips).
- **Select choices** (a contextual action bar, as in Google Photos, Gmail and Mihon): opened by Select, by clicking a row's checkbox (shown on hover or focus at the row's left edge), by ⌘/Ctrl-click or right-click → Select. "n selected" (bold) · All / All shown / Clear · Read (double check) · Unread (double check struck through), as pills with icons. While selecting every row shows its box (solid accent when checked) and the search still works: "All" adds the rows shown. Marking ends selecting. Click a row toggles it, Shift-click selects a range.
- **Rows:** no rules. Below a 56rem content width two lines: "Chapter 12" (bold, tabular) + title (ash); group · date (meta, dim). From 56rem one line in fixed columns so the width is used and rows align: number (96px), title (fills), group + "n versions ▾" pill (240px), date (112px, right-aligned; brighter, and "No date" for missing ones, while sorting by release date), status (128px, right-aligned: "Last read" / "Page n" shu pill, "Official site ↗", a dim check when read). Read rows dim. Rows are 6px-radius blocks bleeding 12px past the column, raised fill on hover and focus. Selected rows take the raised fill and a run of adjacent selected rows joins into one block (only its ends are rounded). One row per chapter; versions share it and show the preferred group's. Volume labels (12px caps, dim) between rows when the volume changes (number or source order, no filter). `content-visibility: auto`, so long lists render in full without paging.
- **Right-click** (a row, or the selection if the row is in it): Read · Mark as read/unread · Mark previous as read · Mark previous as unread · Versions ▸ · Preferred group ▸ · Select · Open on the source's site.
- **Read marks** live in `store/reads.js` (`reads.json`, every series, keyed by chapter number so all versions share one mark). A chapter is marked read when the reader reaches its last page. Library card progress reads from it.

### SettingRow and SettingsGroup (`settings/SettingRow.jsx`)
- **SettingRow:** label (bold 14) + description (meta, ash, ≤ 68ch) left, control right, seam below, at least 64px tall. Selects share one width (`CONTROL`, 192px) so controls form one column; on narrow widths the control wraps under its label, right-aligned.
- **SettingsGroup:** a Section-type title (+ optional one-line description, optional action on the right), then its rows. Rows have a seam below each one, never above the first (the tab strip or title already closes the space). 40px between groups, 12px from title to rows.
- **Settings screen:** six tabs (Regroup v3, see Design decisions): **Appearance · Library · Reader · Sources · Storage · About**; the tool row adapts to the page's width (Redo A "Tabs that adapt"): chosen by measuring the tab labels against the row, never a guessed breakpoint: **wide** = tabs + an open 12rem search field fit; **tabs** = tabs + a round search button; **menu** = a "Reader ▾" menu + the search button; the button swaps the row for a full-width field with Cancel (Esc too); the field stays while it holds text. Search: typing shows every tab's matching rows, live and usable, under the tab names; a matching tab or group name shows it whole; tabs show none selected while searching. Every tab is small titled groups named after what they change; rarely changed rows sit in a closed **More options** fold at the tab's end (`MoreOptions` in `SettingRow.jsx`: a quiet 44px ash button with a chevron, rows below it when open; while searching it has no button, shows its matching rows and hides with none). Appearance = Colours (Mode, Theme), Window (Frosted glass, macOS), Covers (Cover size). Library = Tabs (Continue, Favourites, Opens on while Continue is on) · Shelves (Default shelf, then the list: drag handle, click the name to rename, add at the end) · History (Clear history…, asks first) · More: History rows show (Chapters, Time read, When, Where you stopped). Reader = New series start with (the rows the reader panel reuses + Detect reading mode) · Between chapters (strip: Label / Half / Full / Nothing; paged: Label / Full page / Nothing) · Page (click to turn, background, dim) · More: hide controls after, space around pages, webtoon strip width, space between webtoon pages, pages to load ahead. Sources = Installed / Available (Segmented, search, language; sites not responding behind "Show n…") · Explore and tracking (Explore lists series from; Kitsu and MangaUpdates log in/out; Needs attention when a sync failed) · Repos (community switch and, when on, the repo list: name + "Official", facts line, short address; a failing repo shows a red dot and plain words, `lib/repos.js`; adding loads it first) · More: Show 18+ sources, AniList and MyAnimeList (read-only). Links in the empty list scroll to Repos. Storage = This computer bar · Downloads (limit, delete after reading, Open Downloads) · Caches (image, data) · More: Data folder, Reset settings… (asks first; keeps shelves, made themes, repos, per-series reader choices, the library). About = mark (48px), "Dokusho" (18 black) and one ash line "A manga reader for your desktop · Version n", then four quiet links (44px rows, label + dim ↗). A group may have a description without a title.
### History (`screens/History.jsx`, `lib/sessions.js`, `hooks/useReadingSession.js`)
- One row per **reading session**, newest first, grouped by day (the Label style). A session runs from opening a series in the reader until another series is opened in the reader (reopening the same series goes on with it, across restarts). Row: checkbox (on hover; always while selecting), 56px cover, title (16px bold), then the facts chosen in Settings → History: `Ch 18 → 25 · 8 chapters` / `42 min read · 21:40 · Stopped at ch 25, p 12` (or `Finished ch 103`). Click = continue at the last chapter and page (selecting: toggles). **No ×**: a ⋯ button and right-click open the same menu: Continue · ch 25, p 12 · Open series · Show/Hide the chapters (one line each: `Ch 25 to page 12 · 7 min · 1 break`) · Select · Remove all <series> sessions… · Remove this session… (destructive). Every remove asks first and also deletes the session's events.
- Time: a turn, scroll, key or click within 2 min of the last one counts as reading for the chapter in view; a longer gap is a break (not counted). The last stretch before closing counts only if it's under 2 min. Events in dokusho.db `reading_events` (reader_open/close, chapter_start/finish, page, break_start/end), local only, for later stats. The old per-chapter history became sessions once (runs of one series), without times.

### Segmented (`base/Segmented.jsx`)
Two or three pages of one place (Sources: Installed / Available). Raised track with a seam, 8px radius, 36px; the chosen segment is the soft accent, others ash with hover bone; counts in tabular 12px. Not for top-level sections: those use UnderlineTabs.

### Reader
The page leads; chrome recedes. Top bar (back, series in ash, chapter in bold, page n / total in dim tabular, settings) shows **only when reached for**: the pointer in the top 80px or on the bar (it stays while the pointer is there and fades out `reader_chrome_delay`, default 2s, after it leaves), keyboard focus inside it, the settings panel open, or a click in the middle of the page (toggles it). Scrolling down hides it; scrolling up, opening the reader and reaching a new chapter never show it. No blur panel, a ground-to-transparent gradient behind it. No progress line (removed 2026-12-17, user): the page count in the top bar is the only progress. Click zones: left third / right third turn pages (mirrored for right-to-left), middle toggles the bar. Works at half-screen: chrome wraps nothing, the title truncates first.
- **Chapters run on** (decision 2026-12-18; `lib/chapterFlow.js`, `hooks/useChapterChain.js`): the opened chapter and the readable chapters around it are one flow. When the current chapter is the first or last one loaded, the chapter beyond it loads; site-only chapters and other groups' versions are stepped over. Webtoon and Vertical are **one endless strip** both ways: a chapter added above doesn't move the view (`StripView` keeps the element at the middle in place itself; WKWebView has no `overflow-anchor`), and only the current chapter and two either side are drawn. The paged modes turn straight from a chapter's last page into the next. No silent jump to another screen: the reader never leaves the reader route between chapters.
- **Between chapters** (Settings → Reader → Between chapters; per series in the reader panel, which shows only the current mode's row): strip **Label** (one line between hairlines: "Chapter 42" bold, title ash) · **Half screen** (default; a card half the window tall: "Finished Chapter 41" dim meta, "Chapter 42" black 24, title ash) · **Full screen** (the same card, a window tall, "Keep scrolling ⌄") · **Nothing**. Paged **Label** (no stop; a chip "Chapter 42 · title" over the window's top for 2s on page 1) · **Full page** (default; the card is one page of the flow, "Next to start · Previous to go back") · **Nothing**. A site-only chapter ("Chapter 42 isn't available here · Open on site ↗", shu link) or a number gap ("Chapter 42 isn't listed by this source") always gets a divider, whatever is chosen, and the flow goes on. A chapter that fails shows "Chapter 42 didn't load" + Try again in its place and the flow stops there. After the newest chapter: "Finished Chapter 43 / You're caught up / There's no newer chapter yet" + Back. Breaks sit on the theme's ground so they read on a black or white page background.
- **Spreads** (two pages): pairs run on across chapters (an odd last page pairs with the next chapter's page 1; the bar says "Ch. 41–42", no page count). A Full page divider takes the free pane beside an odd last page, else has a screen of its own, and the next chapter pairs from its page 1. Pairs count from the opened chapter's page 1, so the chapter loading above never shifts them. Wide (scanned two-page) pages aren't detected: they pair like any page.
- **Vertical** mode: manga pages one under another, 8px apart, each as tall as the window (× zoom), centred; zoom past 100% scrolls both ways. Detection never picks it.
- **Read and position:** a chapter is read when its last page passes the middle of the window (strip) or is turned to going forward (paged; also the page the reader opens on); chapters jumped over with ⇧↓ and pages turned back onto aren't. The position (the page at the middle of the window, or the screen's first page; a divider counts as the next chapter's page 1) is saved 1s after it settles and on leaving, for whichever chapter it's in: library, history, read marks and trackers follow the chapter being read, not the one opened. Continue and History open at the saved chapter and page.
- **Fit:** "Whole page" fits the page (or spread) to the window height; "Fill the width" spans the width and scrolls down. Zoom (50–200%) scales either and pans by scrolling. A spread's pages meet at the spine (right-to-left: the first page sits on the right).
- **Settings panel** (S or the bar's settings button): the Settings → Reader rows plus the current mode's Between chapters row, in popover skin at the top-right edge, with a "Shortcuts ?" link; `?` opens the same panel with the shortcut list. A click on the page or Esc closes it.
- **Per series:** changes in the reader panel or by key (F, D, + / −) apply to that series only (`settings.series_reader`, keyed `source:id`); Settings → Reader holds the defaults. The panel says "For <series> only", names how the mode was picked, and offers "Reset this series".
- **Mode detection:** on the first open of a series with no mode of its own, the mode is picked once and kept: any webtoon signal (source's reading mode, or a Long Strip / Webtoon / Manhwa / Manhua tag) wins; otherwise tall first pages (median height ≥ 2.2× width) mean webtoon; otherwise the source's left/right answer or a Manga tag; otherwise the default (`src/lib/readingMode.js`).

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

### Scrolling (every screen; user rule 2026-12-17)
Every screen is in the **compact view from the start**; nothing about the header changes while scrolling (user: "make it same from start", after trying a title that faded into the strip on scroll and a view that held on tab switches).
- **Title in the strip:** the screen's title (bold 13px) and its meta (ash: "42 series · 3 in progress", "from MangaDex", "n chapters read") sit in the top strip's slot from the start (`ScreenHeader`). No big page title. The series page shows ‹ Back and the series title there from the start; its own big title stays in the header as content.
- **Tool row pinned:** the screen's tools form one row at the top of the page from the start (`base/StickyBar.jsx` via `ScreenHeader` children): tabs or chips first (flex-1), then search and buttons on the right, sitting above the tabs' line. Library: shelf chips · search · Import. Explore: lens tabs, then the query bar on its own line (full width). Settings: the six tabs · search. History: search · Select (only with sessions; Select adds n selected · Select all · Remove…). Full bleed, `.page-bar` (solid, or only a blur over glass); a hairline fades in under it once content passes under. The series page's chapter toolbar sticks the same way when it's reached.
- No big titles, no fades on scroll, no keeping or restoring views on switch; a switch just shows the new content.
- **Explore** (screen `screens/Browse.jsx`, route `/browse`; decision B + C's list, see Design decisions). Every view is a **lens**: a query. Built-in: For you (`sort:match -is:read -is:library`), Popular (`sort:popular`), Latest (`sort:latest`); saved lenses follow; `+` starts an empty one. Lens tabs = UnderlineTabs. **Query bar** (`browse/QueryBar.jsx`), **simple first** (user 2026-12-17: don't overwhelm; syntax behind an info button): soft raised field (min 44px, 12px radius), search icon, the lens's filters as chips **in plain words** ("Best match", "Not read", "After 2019"; `lib/query.js` `describe`; the exact filter in a mono tooltip; 28px pills, soft accent, a `-` filter muted on the ground), then "Search titles". No syntax is shown unasked: the **ⓘ button** ("Filters you can type") opens a menu of filters in plain words with a dim mono example each; picking one types its key into the field; a footer says Space/Enter makes a chip, click removes. A typed filter becomes a chip on space/Enter; Backspace in an empty field takes the last chip back. While the query differs from its lens: Reset (ghost) + Save as lens (soft accent; dialog shows the query in plain words); a saved, unedited lens shows Delete lens; a 20px rule, then ⓘ and Taste (sliders icon; label hides below 48rem). Actions stay at the right end when chips wrap; chips and actions enter with tool-in (200ms). Focus = shu border + 3px soft ring on the whole bar; ⌘K focuses it (hint while empty); Esc clears the typed text. Skeletons carry a reason line when the lens scores; empty and failed states use the screen's title + muted line + outline button pattern, and name the sources that didn't answer. Grid = the shared cover grid; with `sort:match` and a taste, each poster shows its match % (pill top right, dark glass) and one muted reason line under the cover ("Because you read X", "Same author as X", "Romance · Drama"). **Explore reads open manga databases, not installed sources** (AniList, MangaUpdates, Kitsu, MyAnimeList via Jikan; `lib/opendata/`): which ones is a setting (Settings → Sources → Explore and tracking → "Explore lists series from", explore.json `database`), not a control on the screen; `in:anilist` etc. still narrows a query. All = one merged grid (`lib/opendata/merge.js`: same title or alt title, year ± 1; tags unite); **database names never show on cards or in the meta line** (user 2026-12-18). Beside the lens tabs a three-icon toggle (muted track, soft-accent current, tooltips): **Everything** · **In your sources** (cards your library or a source carries; the cards on screen are checked two at a time and appear as they're found; the meta line counts what's still checking; the next page waits for the checks) · **On this computer** (imported folders and series with downloads). A database card opens the series picked for it with Read with…, else its **info page**. Right-click a card → Not interested (hidden; the sheet can show them again). **Taste sheet** (`browse/TasteSheet.jsx`, right sheet): "Boost a tag…" field (leading +), then Learned (tags by weight: 0–100, dim, right-aligned, no bars) and Muted sections, 40px rows with a hover fill, Boost / Mute icon toggles (soft accent when on), hidden series count + Show again. New users: a one-line hint above the grid links to the sheet.
- **Search** (`base/SearchField.jsx`; Library, Browse, Settings): always open, the soft field (36px, full radius, raised fill, no border, leading icon, native search styling off); ⌘K hint in Library. No hover-expanding (user found it janky and it covered the tabs).
- **Tab underline** (`UnderlineTabs`): one shu bar glides to the chosen tab (transform only, 300ms), fades when none is chosen; no jump.
- **Scroll bars** stay hidden until you scroll: thin, token colour (`--input`) while an element scrolls and 900ms after (`lib/scrollbars.js` marks it `data-scrolling`; `global.css`). A screen's scroll bar starts below its pinned tool row (`--bar-h`, set by `StickyBar pinned`).
- **Mini interactions** animate only transform, opacity or clip-path (never width or layout), on the house curve.

### Navigation
- Sidebar = the top-level places (Library, Explore, History, Settings). Favourites is a Library tab. Details and Reader are pushed on top; Back (button, ⌘[, mouse back) returns.
- Going back to Library or Browse restores its scroll position, shelf/tab and query.
- Continue always means "the saved chapter at the saved page".
- Sources are chosen inside Explore with `in:`, not in the sidebar or a dropdown.

### States
- **Loading:** skeletons in the shape of the content (cover blocks, row bars) in hover lacquer with a pulse; never a centered spinner over content. Buttons show a progress verb.
- **Empty:** section title + one teaching sentence + at most two actions ("Install a source", "Import a folder").
- **Error:** one plain sentence naming what failed and what to do, plus a Retry button. A source error never blanks the whole screen.
- **Unavailable:** say why in words (e.g. "Chapters for this series are only on the official site") with a link out, instead of an empty list.

### Keyboard
- Global: ⌘B sidebar, ⌘K focus search (Library, Explore), Esc closes the top overlay, Tab order follows reading order, every control shows the shu focus ring.
- Reader: → / ← next / previous page (swapped in right-to-left), Space next page (Shift+Space back), ↑ / ↓ scroll in the strip modes, ⇧↓ start of the next chapter / ⇧↑ start of this one, then of the previous (chapters jumped over aren't marked read), + / − / 0 zoom in / out / reset, F fit width / height, D one / two pages, S settings panel, ? shortcuts, Esc leaves the reader.

## Do's and Don'ts

### Do:
- **Do** use the shadcn token names (`bg-background`, `text-muted-foreground`, `text-dim`, `border-border`, `text-shu`, `border-shu`); both themes come free.
- **Do** open every top-level screen with `Screen` + `ScreenHeader`, and use `UnderlineTabs`, `ShelfChips`, `useGridClass()`, `SettingRow` instead of new variants.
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
| 2026-12-18 | Card ⋯ menu, series Download icon | (none: user's direct request) | n/a | **Library cards: ⋯ on the cover (hover/focus, scrim circle top-right) opens the right-click options; series header: Download icon menu (Next 5 unread · All unread · All chapters, with counts)** | Card options gained Download (same three) and Favourite, shown only with the Favourites tab on (same rule as the header heart). No canvas drawn; ask if it should look different. |
| 2026-12-18 | Settings regroup: 11 tabs → 6 | [Dokusho settings](https://claude.ai/artifact/HxMp2DPZ6LxVRGMMwpobAT), board "Regroup: 6 tabs + More options (v3)" | Tabs: 7 (Tracking own tab) · 5 (General, Sources holds Tracking). Simplify: move only · move + fold rare ones · move + cut. Long tabs: one page · switcher. Layout: Redo A tabs vs Redo B side list | **6 tabs** (user picked 7 and "tracking + Explore choice inside Sources"), **move + fold rare ones** into More options, **one scrolling page**, **Redo A tabs kept** (user, for consistency with the other screens) | Nothing removed. Shelves + History → Library; Repos + Tracking → Sources; Advanced split into Reader (detect mode, load ahead) and Storage (data folder, reset). Claude: Controls + Page merged into Page; webtoon rows into the fold with "webtoon" in their names. |
| 2026-12-18 | Downloads: where they live | [Dokusho downloads](https://claude.ai/artifact/5Db7WeYwK5CAJhK2uUyodZ) | A Downloads screen (sidebar item) · B Library "Downloaded" tab + strip indicator · C Settings → Storage + sidebar progress; board D: series page ↻ check for new chapters | **A + C** (user, "1+3") and **D** as drawn | Built: `screens/Downloads.jsx` (sidebar item; Downloading/Downloaded pills, search, Pause all, rows with progress / waiting / failed + Try again, series rows with ⋯ Delete read chapters… / Delete downloads…, limit + Delete all… at the foot; then (user) the foot removed: ⋯ in the tool row holds Storage settings… and Delete all downloads…, the limit lives only in Settings → Storage, the strip meta says "2.2 GB of 5 GB"), Settings → Storage (`StorageSettings.jsx`: one bar for downloads/image cache/data cache, limit, delete after reading, the two cache rows moved here from Advanced), sidebar progress card (expanded only), ↻ beside the chapter count with "checked n min ago" (⌘R). Real app controls (Pill, Select, SettingRow) instead of the canvas's drawn ones. |
| 2026-12-18 | Explore series page: find and add | [Explore series page: find and add](https://claude.ai/artifact/Tg3tyc1ES3pR1TP8oR364N) | A Where to read · B One button · C Availability column | **C**, full width, A's layout when narrow | User added: stats and the chapter list below, no database names, database choice moved to Settings, a 3-icon local/remote toggle in Explore. |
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
| 2026-12-17 | Settings responsive redo + search | [Dokusho settings](https://claude.ai/artifact/HxMp2DPZ6LxVRGMMwpobAT), boards Redo A/B/C | A tabs that adapt · B side list when wide · C search first, chips | **A Tabs that adapt** (I recommended C) | User: settings has no breakpoints, search looks bad. Each board shows wide / medium / narrow. |
| 2026-12-17 | Compact from the start | (chat) | fade title on scroll · keep view on switch · compact from the start | **Compact from the start, every screen** (user) | Replaces the two rows above it in practice. |
| 2026-12-17 | Switching while scrolled | (chat, user's two ideas) | keep the compact view until scrolled up · compact from the start | **Keep the compact view** (my pick from the user's ideas: compact from the start would drop every big title) | `StickyBar keep` |
| 2026-12-17 | Settings categories and layout | [Dokusho settings](https://claude.ai/artifact/HxMp2DPZ6LxVRGMMwpobAT) | Categories: Appearance · Library · Reader · Sources · About (Advanced removed: reader options join Reader, repos join Sources). Layout: A side list · B top tabs regrouped · C one page with an index | **B top tabs**, with the user's own tab list: Appearance, Library, Shelves, Reader, Sources, Repos, Advanced, About | Advanced kept (user). Then (user: "population is not good") contents regrouped per tab, board "What each tab holds (v2)": nothing dropped, cover size + space around pages restored, hide-controls delay, clear history, data folder + reset added (user picked all four). |

| 2026-12-17 | Explore (Browse redesign): recommendations + query language | [Dokusho explore](https://claude.ai/artifact/WudfyTYsqSqaH36J44Lz7R) | A rows that explain themselves · B the query is the algorithm (lenses + chip query bar) · C taste panel beside results | **B + C's tag list as a sheet** (my recommendation; user picked it). Built 2026-12-17. | User: source dropdown looks bad; wants recommendations from history, full control, a filter language in the bar, data in a local DB. |
| 2026-12-17 | Info page, downloads marks, Settings → Tracking | (none: Claude on autopilot, user's request) | n/a | **Reuse the series page's parts; quiet text marks; tracking as plain rows** | No canvas was drawn; ask for options if any of these should look different. |
| 2026-12-18 | Reader chapter continuity | [Reader chapter continuity](https://claude.ai/artifact/KcqDZ6TyDG1gy5cWi1YMP7), boards 1 webtoon strip · 2 manga A/B/C · 3 settings | Divider: label · half · full · nothing. Manga: A divider page · B follows the setting · C vertical strip | **All of them, as settings in Settings → Reader** (user). Strip (webtoon + new Vertical mode): Label · Half · Full · Nothing, default **Half**. Paged: Label · Full page · Nothing, default **Full page**. Bar shows only when the pointer reaches for the top (user: never on its own at a new chapter); scrolling down hides it. Previous chapter loads above too. Bar also on Tab focus, panel open, mid-page click; not on scroll up. Gaps: divider says so and the strip goes on. Load error: inline Try again, strip stops. Chapter keys ⇧↑/⇧↓. Paged label: chip on page 1 for 2s. Spreads run on across chapters. Vertical: small gap, own width. History → one row per session (ends on opening another series; fields chosen in Settings → History; remove only on the row and in Settings → History, both confirm; old rows grouped into sessions; raw reading events kept in SQLite for later analytics). History rows: no × (user: deleting must not be easy), a ⋯ menu (Continue, Open series, Show the chapters, Select, Remove all <series> sessions…, Remove this session…) + right-click, and Select like the chapter list (n selected · Select all · Remove…). Break = 2 min idle; History gets its own Settings tab; removing a session deletes its events. Boards 4–6. | Approved 2026-12-18 (user: "everything is good to go"). Build order: reader first, History sessions on its own branch (`feat/history-sessions`, sessions + reading_events tables, user OK'd the migration 2026-12-17). Reader built on `fix/Reader-chapters-continuity` (options are Selects like every other setting row; wide pages not detected). |
