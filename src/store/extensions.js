// src/store/extensions.js
import { atom } from 'jotai';
import { invoke } from "@tauri-apps/api/core";

// Installed source manifests (see src-tauri/src/extensions/models.rs)
export const extensionsAtom = atom([]);

// Read: installed extensions. Write: reload them from the backend.
export const loadExtensionsAtom = atom(
  (get) => get(extensionsAtom),
  async (get, set) => {
    try {
      const list = await invoke("get_all_extensions");
      set(extensionsAtom, list);
      return list;
    } catch (error) {
      console.error("Failed to load extensions:", error);
      set(extensionsAtom, []);
      return [];
    }
  }
);
