// One TanStack Query client for every source and database answer. Each answer is kept in memory while
// something uses it (and 10 minutes after), and in cache.redb (src-tauri/src/cache_db.rs) for 7 days, so a
// revisit or a relaunch shows it at once; when it is older than its freshness below, it refreshes behind the scenes.
import {QueryClient} from "@tanstack/react-query";
import {experimental_createQueryPersister} from "@tanstack/query-persist-client-core";
import {invoke} from "@tauri-apps/api/core";
import {callSource} from "@/lib/sources";
import {callDb} from "@/lib/opendata/index.js";

const MIN = 60e3;
// How long an answer counts as fresh, per method (user's choice: details 1 day, chapters 1 h, lists 15 min).
// Page lists hold short-lived links (MangaDex's expire in ~15 min), so they are fresh 10 min and never saved.
const FRESH = {getDetails: 24 * 60 * MIN, getChapters: 60 * MIN, getPopular: 15 * MIN, getLatest: 15 * MIN, search: 15 * MIN, getPages: 10 * MIN};

export const persister = experimental_createQueryPersister({
  storage: {
    getItem: (key) => invoke("cache_get", {key}),
    setItem: (key, value) => invoke("cache_set", {key, value}),
    removeItem: (key) => invoke("cache_remove", {key}),
  },
  maxAge: 7 * 24 * 60 * MIN,
  prefix: "q",
  buster: "1",
  filters: {predicate: (q) => q.queryKey[2] !== "getPages"},
});

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 10 * MIN,
      retry: 1,
      refetchOnWindowFocus: false,
      persister: persister.persisterFn,
    },
  },
});

/** Query options for a source plugin call: useQuery(sourceQuery("mangadex", "getDetails", id)). */
export const sourceQuery = (id, method, ...args) => ({
  queryKey: ["source", id, method, ...args],
  queryFn: () => callSource(id, method, ...args),
  staleTime: FRESH[method] ?? 0,
});

/** Query options for an open-database call (lib/opendata). */
export const dbQuery = (id, method, ...args) => ({
  queryKey: ["db", id, method, ...args],
  queryFn: () => callDb(id, method, ...args),
  staleTime: FRESH[method] ?? 0,
});

/** A source call through the cache: the kept answer when it is fresh, else a new one. */
export const cachedSource = (id, method, ...args) => queryClient.fetchQuery(sourceQuery(id, method, ...args));
export const cachedDb = (id, method, ...args) => queryClient.fetchQuery(dbQuery(id, method, ...args));

/** Settings → Advanced: forget every kept answer, in memory and on disk. Returns the bytes freed. */
export const clearAnswerCache = () => { queryClient.clear(); return invoke("cache_clear"); };
