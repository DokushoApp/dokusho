// MyAnimeList through Jikan (api.jikan.moe/v4, read-only, 3/s and 60/min: Rust paces it).
import {clean, request, stats, status} from "./common.js";

const API = "https://api.jikan.moe/v4";
const ADULT = /^(hentai|erotica)$/i;
// "Miura, Kentarou" → "Kentarou Miura"
const name = (n) => String(n).split(", ").reverse().join(" ");

export const toItem = (m) => {
  const genres = [...(m.genres ?? []), ...(m.explicit_genres ?? []), ...(m.themes ?? []), ...(m.demographics ?? [])].map(g => g.name);
  return {
    source_id: "db:mal", id: String(m.mal_id),
    title: m.title_english || m.title,
    altTitles: [m.title, m.title_english, m.title_japanese, ...(m.title_synonyms ?? []), ...(m.titles ?? []).map(t => t.title)].filter(Boolean),
    cover: m.images?.jpg?.large_image_url || m.images?.jpg?.image_url, description: clean(m.synopsis),
    tags: genres, authors: (m.authors ?? []).map(a => name(a.name)),
    status: status(m.status), year: m.published?.prop?.from?.year ?? null,
    popularity: m.members ?? 0, nsfw: genres.some(g => ADULT.test(g)), url: m.url,
    stats: stats({score: m.score, rank: m.rank, members: m.members, favourites: m.favorites, chapters: m.chapters, volumes: m.volumes}),
  };
};

const page = (path) => request(`${API}${path}`).then(d => ({manga: (d.data ?? []).map(toItem), hasNextPage: Boolean(d.pagination?.has_next_page)}));

export default {
  id: "mal", name: "MyAnimeList",
  getPopular: (p) => page(`/top/manga?filter=bypopularity&page=${p}`),
  getLatest: (p) => page(`/manga?status=publishing&order_by=start_date&sort=desc&page=${p}`),
  search: (text, p) => page(`/manga?q=${encodeURIComponent(text)}&order_by=members&sort=desc&page=${p}`),
  getDetails: (id) => request(`${API}/manga/${encodeURIComponent(id)}/full`).then(d => toItem(d.data)),
};
