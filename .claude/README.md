# .claude — start here

The single source of truth for agents working on Dokusho. Read this file first, then only the file your task needs.

| File | What it holds | Read it when |
|---|---|---|
| `.claude/HANDOFF.md` | Last session's state: done, pending, tried-and-failed, next. Gitignored; may be absent. | Always, first, if it exists |
| `.claude/PRODUCT.md` | Users, purpose, positioning, constraints, product principles | Any feature or UX decision |
| `.claude/DESIGN.md` | Design system: tokens, type, components, layout and motion rules | Any UI change |
| `graphify-out/GRAPH_REPORT.md` | Code graph: modules, most-connected nodes, communities (generated) | Before broad code searches |

`PRODUCT.md` and `DESIGN.md` at the repo root are symlinks to the files here (the impeccable design tool reads the root).

## Project map

- **Stack:** Tauri 2 (Rust) + React 18 + Vite, Tailwind v4, shadcn/ui (Radix), jotai, lucide icons. Package manager: pnpm.
- **Run:** `pnpm tauri dev` · **Build:** `pnpm build` (frontend), `pnpm tauri build` (app) · **Rust tests:** `cd src-tauri && cargo test --lib`
- **Frontend:** `src/screens` (Library, Browse, History, Downloads, MangaDetails, Reader, Settings) · `src/components/{base,browse,details,reader,settings}` · shadcn primitives in `src/components/ui` · hooks in `src/hooks` · jotai stores in `src/store` · source calls and image URLs in `src/lib/sources.js`.
- **Backend:** `src-tauri/src/library` (local folder/CBZ import) · `src-tauri/src/extensions` (source plugins: `runtime.rs` QuickJS sandbox, `wasm/` WASM sources from `.aix` packages (`mod.rs` adapter, `host/` the functions sources import; origin in `THIRD_PARTY_NOTICES.md`), `service.rs` install/remove, `image_proxy.rs` `dokusho-img://`, `net_guard.rs` keeps every source request off this computer and the local network) · `src-tauri/src/open_data.rs` (Explore's databases + tracker logins: allowlisted hosts, per-host pacing, 10-minute answer cache, tokens in the keychain) · `image_cache.rs` (covers/pages on disk, 512 MB LRU, used by the image proxy; PNGs stored as lossless WebP when smaller) · `cache_db.rs` (`<AppCache>/cache.redb`, redb key-value file apart from dokusho.db: TanStack Query's per-query persister; entries go after 7 days; Settings → Advanced → Data cache clears it) · `downloads.rs` (offline chapters in `<AppData>/downloads`, one worker, 4 pages in flight, queue survives restarts; the reader reads them first). Frontend: source/database answers go through TanStack Query (`src/lib/queryClient.js`: `sourceQuery`/`dbQuery` for useQuery, `cachedSource`/`cachedDb` for plain calls; fresh: details 1 day, chapters 1 h, lists 15 min, page lists 10 min and never saved). `src/lib/opendata/` (one adapter per database, `merge.js`), `lib/trackers.js`, stores `explore`, `tracking`, `downloads`. Library/settings/history/reads are saved in `dokusho.db` (SQLite, `src-tauri/src/db.rs`, `documents` table, one JSON row each) through `src/lib/jsonFile.js`; the first read imports the old `<name>.json` (kept as backup; unparsable → `.bak`); series identity = `lib/sameManga.js` (id + source).
- **Sources:** installable plugins from repo `index.json` files. Contract and the MangaDex plugin live in the extensions repo (local: `~/Dev/dokusho-extensions`, see its README). Live plugin test: `DOKUSHO_TEST_REPO=<repo> DOKUSHO_TEST_SOURCE=mangadex cargo test --lib live_source -- --ignored --nocapture`. WASM sources: any `.aix` repo works (e.g. `https://raw.githubusercontent.com/Aidoku-Community/sources/gh-pages/index.min.json`); live test: `DOKUSHO_WASM_REPO=<index.min.json> DOKUSHO_WASM_SOURCES=id1,id2 cargo test --lib live_wasm -- --ignored --nocapture`. HTTP clients use rustls: macOS native TLS stops at 1.2 and api.mangadex.org needs 1.3.

## Rules for agents

- Keep this folder current: when you learn or change something durable, update the file that owns it. Don't scatter agent docs elsewhere in the repo.
- Add a new file here only when the knowledge fits none of the above, and add its row to the table.
- Don't compact: when context runs long, rewrite `.claude/HANDOFF.md` (done / pending / tried and failed / next / decisions) and start a fresh session.
