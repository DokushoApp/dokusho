// JSON files in the app data folder (settings, library, history), read and written so a crash can't lose them.
import {BaseDirectory} from "@tauri-apps/api/path";
import {exists, readTextFile, rename, writeTextFile} from "@tauri-apps/plugin-fs";

const FILE = {baseDir: BaseDirectory.AppData};
const MOVE = {oldPathBaseDir: BaseDirectory.AppData, newPathBaseDir: BaseDirectory.AppData};

/** The parsed file, or `fallback` when it's missing. A file that won't parse is moved to `<name>.bak`, so the next save can't destroy it. */
export async function readJson(name, fallback) {
  if (!(await exists(name, FILE))) return fallback;
  const text = await readTextFile(name, FILE);
  try {
    return JSON.parse(text);
  } catch (err) {
    console.error(`${name} is damaged; it was kept as ${name}.bak`, err);
    await rename(name, `${name}.bak`, MOVE);
    return fallback;
  }
}

const queues = new Map(); // one write at a time per file: two writes sharing a temp file would clash

/** Write to `<name>.tmp`, then rename over `name`: a crash mid-write leaves the old file whole. */
export function writeJson(name, data) {
  const text = JSON.stringify(data);
  const write = (queues.get(name) ?? Promise.resolve())
    .catch(() => {})
    .then(async () => {
      await writeTextFile(`${name}.tmp`, text, FILE);
      await rename(`${name}.tmp`, name, MOVE);
    });
  queues.set(name, write);
  return write;
}
