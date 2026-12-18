// Shared by the open-database adapters. Requests go through Rust (src-tauri/src/open_data.rs): allowlisted hosts only.
import {invoke} from "@tauri-apps/api/core";

export const request = (url, {method = "GET", body, tracker} = {}) => invoke("open_data", {url, method, body, tracker});

/** Plain text from a database description (HTML tags and markdown links/emphasis out). Rendered as text, never HTML. */
export const clean = (s) => s == null ? "" : String(s)
  .replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")
  .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/(\*\*|__)/g, "")
  .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/\n{3,}/g, "\n\n").trim();

/** One status vocabulary for every database (query.js `status:`): ongoing, completed, hiatus, cancelled, or null. */
export function status(s) {
  const v = String(s ?? "").toLowerCase();
  if (/releasing|publishing|current|ongoing/.test(v)) return "ongoing";
  if (/finished|complete/.test(v)) return "completed";
  if (/hiatus/.test(v)) return "hiatus";
  if (/cancel|discontinued/.test(v)) return "cancelled";
  return null;
}

/** One stats shape for every database: {score (0–10), rank, members, favourites, chapters, volumes}, missing ones left out. */
export const stats = (s) => Object.fromEntries(Object.entries(s).filter(([, v]) => Number.isFinite(Number(v)) && Number(v) > 0).map(([k, v]) => [k, Number(v)]));
