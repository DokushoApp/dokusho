// Saved documents (settings, library, history, reads) in dokusho.db (src-tauri/src/db.rs).
// The first read imports the old JSON file of the same name; the file stays as a backup.
import {invoke} from "@tauri-apps/api/core";

/** The parsed document, or `fallback` when there's none. A damaged old file is moved to `<name>.bak` by the import. */
export async function readJson(name, fallback) {
  const text = await invoke("store_read", {name});
  return text == null ? fallback : JSON.parse(text);
}

const queues = new Map(); // one write at a time per document, so saves land in order

/** Save the whole document in one transaction. */
export function writeJson(name, data) {
  const json = JSON.stringify(data);
  const write = (queues.get(name) ?? Promise.resolve())
    .catch(() => {})
    .then(() => invoke("store_write", {name, json}));
  queues.set(name, write);
  return write;
}
