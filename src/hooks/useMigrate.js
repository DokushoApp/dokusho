import {useAtom, useSetAtom} from 'jotai';
import {mangaListAtom, saveLibraryAtom} from '@/store/library.js';
import {moveReadsAtom, seriesKey} from '@/store/reads.js';
import {saveSettingsAtom, seriesReaderAtom} from '@/store/settings.js';
import {migrateList} from '@/lib/migrate.js';

/**
 * migrate(from, to, chapters): move a series to another source. The library entry (if any) moves in place,
 * read marks and per-series reader choices follow it. `chapters` = the new source's chapters for the series.
 */
export default function useMigrate() {
  const [list, setList] = useAtom(mangaListAtom);
  const saveLibrary = useSetAtom(saveLibraryAtom);
  const moveReads = useSetAtom(moveReadsAtom);
  const [prefs, setPrefs] = useAtom(seriesReaderAtom);
  const saveSettings = useSetAtom(saveSettingsAtom);

  return async (from, to, chapters) => {
    setList(migrateList(list, from, to, chapters));
    await saveLibrary();
    await moveReads({from, to});
    const own = prefs?.[seriesKey(from)];
    if (own) {
      const {[seriesKey(from)]: _, ...rest} = prefs;
      setPrefs({...rest, [seriesKey(to)]: own});
      await saveSettings();
    }
  };
}
