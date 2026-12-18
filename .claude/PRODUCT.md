# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

(Tauri 2 desktop app — macOS, Windows, Linux — rendered in the system webview.)

## Users
Avid manga readers with large libraries. They follow many ongoing series across several online sources and local files, read daily, and often read in a split window beside other work (half-screen or narrower).

## Product Purpose
Dokusho (読書, "reading") is a desktop manga reader: one library for local folders/CBZ files and installable online sources, plus a reader that stays out of the way. Success is opening the app, finding the next chapter of any series in seconds, and reading without the UI getting in the way at any window size.

## Positioning
A native, lightweight desktop reader with Tachiyomi-style installable sources: anyone can publish a source repo (`index.json` + sandboxed JS plugin) and the app picks it up with no app update. WASM source repos (`.aix` packages) work too, which opens the existing `.aix` community catalogues.

## Operating Context
- Daily reading sessions, often at night; window sizes from full screen down to a narrow split view.
- Library organised in user-defined categories (Picked Up, Reading, On Hold, Completed, Dropped) with drag-and-drop.
- Reading modes: left-to-right, right-to-left, vertical/webtoon; one- or two-page layouts; zoom.
- Sources installed from repos in Settings → Extension; browsed in Browse (Popular / Latest / Search).

## Capabilities and Constraints
- Stack: Tauri 2, React 18, Tailwind v4, shadcn/ui (Radix), jotai, lucide icons. Keep these.
- Sources run sandboxed in Rust (QuickJS for JS plugins, wasmer for WASM sources); remote images load via `dokusho-img://` proxy. Strict CSP: no remote fonts, scripts or images outside the proxy — fonts must be bundled locally.
- Screens: Library, Browse, History (stub), Manga details, Reader, Settings (General, Library, Reader, Extension, About).
- Themes: light and dark, equal citizens, following the OS by default.
- Explore is discovery from open data: AniList, MangaUpdates, Kitsu and MyAnimeList (Jikan). These four APIs are Explore's only network traffic; sources are only used once the reader picks "Read with…".
- Tracking syncs reading progress to Kitsu and MangaUpdates accounts (tokens in the system keychain). AniList and MyAnimeList stay read-only until Dokusho registers apps with them.
- Performance first: images are cached on disk (512 MB, least recently used out), database answers for 10 minutes, and downloads run one chapter at a time with two pages in flight so reading never slows down.

## Brand Commitments
- Name: Dokusho. Wordmark may use 読書 as an accent.
- English UI for a global audience. Japanese appears only as accent/decoration (wordmark, quiet section marks); nothing a non-Japanese reader needs to understand.
- Existing app icon: `src/assets/icon.png`.

## Evidence on Hand
- README and screenshot `public/library-screen.png` (old look). No testimonials, metrics or press — do not invent any.

## Product Principles
1. The manga is the hero; chrome recedes, especially in the reader.
2. Next chapter in seconds: scanability over decoration for big libraries.
3. Works at every width, down to a half-screen split view.
4. Calm and considered: small details done carefully rather than many features loudly.
5. Open by design: sources are plugins, never hardcoded.

## Accessibility & Inclusion
Keyboard navigation in the reader and lists, visible focus, WCAG AA contrast in both themes, respect reduced motion. Latin and CJK text must both render well.
