// Talks to installed source plugins, which run sandboxed in Rust (src-tauri/src/extensions).
import {convertFileSrc, invoke} from "@tauri-apps/api/core";
import {openUrl} from "@tauri-apps/plugin-opener";

export const DEFAULT_REPO = "https://raw.githubusercontent.com/DokushoApp/extensions/main/index.json";

/** Call a plugin method: getPopular(page), getLatest(page), search(query, page),
 *  getDetails(mangaId), getChapters(mangaId), getPages(chapterId, mangaId). JS plugins and
 *  WASM (.aix) sources share this contract; Rust picks the runtime. */
export const callSource = (sourceId, method, ...args) =>
  invoke("source_call", {id: sourceId, method, args});

let proxyBase; // computed on first use: Tauri internals aren't there at import time outside the app

/** Image URL the webview can load: local files via the asset protocol, remote via the source's proxy. */
export function imageUrl(sourceId, url) {
  if (!url) return "";
  if (sourceId === "local") return convertFileSrc(url);
  proxyBase ??= convertFileSrc("", "dokusho-img");
  return `${proxyBase}?source=${encodeURIComponent(sourceId)}&url=${encodeURIComponent(url)}`;
}

/** Open a plugin-supplied link (e.g. an official-site chapter) in the browser; plugins are untrusted, so http(s) only. */
export function openExternal(url) {
  if (/^https?:\/\//i.test(url || "")) openUrl(url);
}
