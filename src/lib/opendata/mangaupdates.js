// MangaUpdates (api.mangaupdates.com/v1). Search answers carry genres; authors, status and categories come with details.
import {clean, request, stats, status} from "./common.js";

const API = "https://api.mangaupdates.com/v1";
const TYPES = ["Manga", "Manhwa", "Manhua", "Doujinshi", "OEL"]; // no novels
const ADULT = /^(adult|hentai|smut)$/i;

const fromSearch = (r) => ({
  source_id: "db:mangaupdates", id: String(r.series_id), title: r.title, altTitles: [r.title],
  cover: r.image?.url?.original, description: clean(r.description),
  tags: (r.genres ?? []).map(g => g.genre), year: Number(r.year) || null,
  popularity: r.rating_votes ?? 0, nsfw: (r.genres ?? []).some(g => ADULT.test(g.genre)), url: r.url,
  stats: stats({score: r.bayesian_rating, members: r.rating_votes, chapters: r.latest_chapter}),
});

const search = (body) => request(`${API}/series/search`, {method: "POST", body: {perpage: 30, type: TYPES, ...body}})
  .then(d => ({manga: (d.results ?? []).map(r => fromSearch(r.record)), hasNextPage: d.page * d.per_page < d.total_hits}));

export default {
  id: "mangaupdates", name: "MangaUpdates",
  getPopular: (page) => search({page, orderby: "list_reading"}),
  getLatest: (page) => search({page, orderby: "date_added"}),
  search: (text, page) => search({page, search: text}),
  getDetails: (id) => request(`${API}/series/${encodeURIComponent(id)}`).then(r => ({
    ...fromSearch(r),
    altTitles: [r.title, ...(r.associated ?? []).map(a => a.title)],
    tags: [...(r.genres ?? []).map(g => g.genre), ...(r.categories ?? []).filter(c => c.votes >= 5).slice(0, 12).map(c => c.category)],
    authors: [...new Set((r.authors ?? []).map(a => a.name))],
    status: r.completed ? "completed" : status(String(r.status ?? "").match(/\(([^)]*)\)/)?.[1]),
  })),
};
