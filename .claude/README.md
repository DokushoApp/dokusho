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
- **Frontend:** `src/screens` (Library, Browse, History, MangaDetails, Reader, Settings) · `src/components/{base,browse,details,reader,settings}` · shadcn primitives in `src/components/ui` · hooks in `src/hooks` · jotai stores in `src/store` · source calls and image URLs in `src/lib/sources.js`.
- **Backend:** `src-tauri/src/library` (local folder/CBZ import) · `src-tauri/src/extensions` (source plugins: `runtime.rs` QuickJS sandbox, `service.rs` install/remove, `image_proxy.rs` `dokusho-img://`).
- **Sources:** installable plugins from repo `index.json` files. Contract and the MangaDex plugin live in the extensions repo (local: `~/Dev/dokusho-extensions`, see its README). Live plugin test: `DOKUSHO_TEST_REPO=<repo> DOKUSHO_TEST_SOURCE=mangadex cargo test --lib live_source -- --ignored --nocapture`.

## Rules for agents

- Keep this folder current: when you learn or change something durable, update the file that owns it. Don't scatter agent docs elsewhere in the repo.
- Add a new file here only when the knowledge fits none of the above, and add its row to the table.
- Don't compact: when context runs long, rewrite `.claude/HANDOFF.md` (done / pending / tried and failed / next / decisions) and start a fresh session.
