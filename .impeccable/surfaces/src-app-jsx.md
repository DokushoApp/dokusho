---
version: 1
slug: "src-app-jsx"
primary_target: "src/App.jsx"
related_targets: []
---

# Surface brief: Dokusho app shell (all screens)

- **Scope:** whole app: shell/sidebar, Library, Browse, Manga details, Reader, History, Settings (incl. Extension).
- **Mode:** Operate (reader screen: chrome recedes, the page leads).
- **Audience/job:** avid readers with big libraries; find the next chapter in seconds; read at any width incl. half-screen split.
- **Constraints:** Tauri webview, strict CSP (bundle fonts locally), shadcn/Radix components stay, light + dark follow the OS with dark leading. Default landing = whole shelf; Settings option switches it to Continue reading.
- **Open decisions:** new-chapter counts need an update check (not built yet); progress shows only once a chapter has been read in-app.

## Direction contract

**THESIS:** Dokusho is a black lacquer box with an orange lining (the icon's): one quiet black room where the covers carry all the colour and orange appears only for the brand and what is chosen or focused. It refuses the category's grey-on-grey streaming grid with accent badges everywhere.

**OWN-WORLD:** Lacquer black ground (#0E0C0B) with one raised step (#161311) and hairline seams (#2A2522); bone (#EDE7DF), ash (#A39B91) and dim (#6F6861) as the only text tones; shu, the app icon's orange (#D25837; #BD4A2B on paper), for brand, selected and focus only. Light theme: pale paper (#F6F5F2) with lacquer ink. Zen Kaku Gothic New, black weight for the one big screen heading, medium/bold for UI. The app icon tile (cream ど on orange) as the mark. Covers with 6px radius are the only shadowed objects.

**STORY:** The reader opens to their shelf, sees in one glance which series to continue (bold next chapter, exact progress line), opens one, and lands in the next chapter; in the reader everything but the page fades away.

**FIRST VIEWPORT:** Hairline-seamed left rail (ど mark + Dokusho, Library with its shelves nested, Browse, History, Settings at the foot; an icon rail below 1024px or when the user collapses it). Work area: 40px black-weight heading + count line, search with ⌘K and filter on the right; shelves as text tabs with an orange underline on the active one; a responsive cover grid (auto-fill ≥ 140px) with 2px bone progress line, 2-line title, next chapter in bone bold, counts in dim tabular numerals.

**FORM:** Lacquer, own grounded list position 4, seed:a02640c684433eaf. Raises: short neutral ramp (Datamatics); vermilion focus ring (Star atlas); one big heading per screen (Grid specimen); one family, tight display (Guide map); short type scale (Acetate manual).

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
