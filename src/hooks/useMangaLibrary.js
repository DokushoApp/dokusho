import { invoke } from "@tauri-apps/api/core";
import { useAtom } from "jotai";
import { mangaListAtom, saveLibraryAtom } from "@/store/library.js";
import { useCallback } from "react";
import { nanoid } from "nanoid";
import { sameManga } from "@/lib/sameManga.js";

/**
 * Custom hook for manga library operations
 * @returns {Object} Library operations
 */
export function useMangaLibrary() {
  const [mangaList, setMangaList] = useAtom(mangaListAtom);
  const [, saveLibrary] = useAtom(saveLibraryAtom);

  /**
   * Add a manga to the library
   * @param {Object} manga - The manga to add
   * @param {string} categoryId - The category id to add the manga to
   * @returns {Promise<boolean>} Success status
   */
  const addMangaToLibrary = useCallback(async (manga, categoryId) => {
    try {
      // Check if manga already exists
      const existingManga = mangaList.find(m => sameManga(m, manga));

      if (existingManga) {
        // Update existing manga
        const updatedList = mangaList.map(m =>
          m === existingManga
            ? { ...m, category: categoryId, updated_at: new Date().toISOString() }
            : m
        );

        setMangaList(updatedList);
      } else {
        // Create a new manga entry
        const newManga = {
          id: manga.id || nanoid(),
          title: manga.title,
          cover: manga.cover,
          category: categoryId,
          progress: 0,
          last_read: null,
          path: manga.path || '',
          source_id: manga.source_id || 'local',
          description: manga.description || '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };

        setMangaList([...mangaList, newManga]);
      }

      // Save to storage
      await saveLibrary();
      return true;

    } catch (error) {
      console.error("Error adding manga to library:", error);
      return false;
    }
  }, [mangaList, setMangaList, saveLibrary]);

  /**
   * Update a manga's category
   * @param {Object} manga - The manga to update
   * @param {string} categoryId - The new category id
   * @returns {Promise<boolean>} Success status
   */
  const updateMangaCategory = useCallback(async (manga, categoryId) => {
    try {
      const mangaIndex = mangaList.findIndex(m => sameManga(m, manga));

      if (mangaIndex === -1) {
        console.error(`Manga ${manga.source_id}:${manga.id} not found`);
        return false;
      }

      // Create updated list
      const updatedList = [...mangaList];
      updatedList[mangaIndex] = {
        ...updatedList[mangaIndex],
        category: categoryId,
        updated_at: new Date().toISOString()
      };

      // Update state
      setMangaList(updatedList);

      // Save to storage
      await saveLibrary();
      return true;

    } catch (error) {
      console.error("Error updating manga category:", error);
      return false;
    }
  }, [mangaList, setMangaList, saveLibrary]);

  /**
   * Delete a manga from the library
   * @param {Object} manga - The manga to delete
   * @returns {Promise<boolean>} Success status
   */
  const deleteMangaFromLibrary = useCallback(async (manga) => {
    try {
      // Remove from state
      const updatedList = mangaList.filter(m => !sameManga(m, manga));
      setMangaList(updatedList);

      // If it's a local manga, delete the files
      if (manga.source_id === 'local' && manga.path) {
        try {
          await invoke("delete_manga", { path: manga.path });
        } catch (err) {
          console.error("Error deleting manga files:", err);
          // Continue with library update even if file deletion fails
        }
      }

      // Save to storage
      await saveLibrary();
      return true;

    } catch (error) {
      console.error("Error deleting manga:", error);
      return false;
    }
  }, [mangaList, setMangaList, saveLibrary]);

  /**
   * Record the chapter and page being read (library entries only): drives Continue reading and the card's total.
   * Which chapters are read lives in store/reads.js; `chapters_read` is only the pre-reads.json count, kept for seeding.
   * @param {Array} chapters - one per chapter (versions merged), readable ones only
   * @param {number} page - 0-based page to resume at
   */
  const markChapterRead = useCallback(async (manga, chapter, chapters = [], page = 0) => {
    const index = mangaList.findIndex(m => sameManga(m, manga));
    if (index === -1 || !chapter) return;
    const entry = mangaList[index];
    const updated = [...mangaList];
    updated[index] = {
      ...entry,
      last_read: {
        id: chapter.id, number: chapter.number ?? null, volume: chapter.volume ?? null,
        title: chapter.title || '', page, at: new Date().toISOString(),
      },
      chapters_total: chapters.length || entry.chapters_total || 0,
    };
    setMangaList(updated);
    await saveLibrary();
  }, [mangaList, setMangaList, saveLibrary]);

  /** Mark or unmark a favourite. A series not in the library yet is added to `categoryId` first. */
  const setFavourite = useCallback(async (manga, favourite, categoryId) => {
    const now = new Date().toISOString();
    const exists = mangaList.some(m => sameManga(m, manga));
    setMangaList(exists
      ? mangaList.map(m => sameManga(m, manga) ? {...m, favourite, updated_at: now} : m)
      : [...mangaList, {
          id: manga.id, title: manga.title, cover: manga.cover, category: categoryId, favourite,
          progress: 0, last_read: null, path: manga.path || '', source_id: manga.source_id || 'local',
          description: manga.description || '', created_at: now, updated_at: now,
        }]);
    await saveLibrary();
  }, [mangaList, setMangaList, saveLibrary]);

  return {
    setFavourite,
    addMangaToLibrary,
    updateMangaCategory,
    deleteMangaFromLibrary,
    markChapterRead
  };
}

/**
 * Check if a manga is in the library - Utility function that needs to be used with the hook
 * @param {Array} mangaList - The manga list to check against
 * @param {Object} manga - The manga to check
 * @returns {boolean} True if manga is in library
 */
export function isInLibrary(mangaList, manga) {
  return mangaList.some(m => sameManga(m, manga));
}