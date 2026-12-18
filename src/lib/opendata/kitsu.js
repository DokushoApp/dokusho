// Kitsu (JSON:API at kitsu.io/api/edge). Categories come as `included` records.
import {clean, request, stats, status} from "./common.js";

const API = "https://kitsu.io/api/edge";
const LIMIT = 20;
const INCLUDE = "include=categories&fields%5Bcategories%5D=title";

function toItems(d) {
  const names = new Map((d.included ?? []).filter(i => i.type === "categories").map(i => [i.id, i.attributes.title]));
  const people = new Map((d.included ?? []).filter(i => i.type === "people").map(i => [i.id, i.attributes.name]));
  const staff = new Map((d.included ?? []).filter(i => /^(media|manga)Staff$/.test(i.type)).map(i => [i.id, people.get(i.relationships?.person?.data?.id)]));
  return [d.data].flat().map(m => {
    const a = m.attributes;
    return {
      source_id: "db:kitsu", id: String(m.id),
      title: a.titles?.en || a.canonicalTitle,
      altTitles: [a.canonicalTitle, ...Object.values(a.titles ?? {}), ...(a.abbreviatedTitles ?? [])].filter(Boolean),
      cover: a.posterImage?.large || a.posterImage?.original, description: clean(a.synopsis),
      tags: (m.relationships?.categories?.data ?? []).map(c => names.get(c.id)).filter(Boolean),
      authors: (m.relationships?.staff?.data ?? []).map(s => staff.get(s.id)).filter(Boolean),
      status: status(a.status), year: Number(String(a.startDate ?? "").slice(0, 4)) || null,
      popularity: a.userCount ?? 0, nsfw: a.ageRating === "R18" || Boolean(a.nsfw), url: `https://kitsu.app/manga/${a.slug}`,
      stats: stats({score: Number(a.averageRating) / 10, rank: a.ratingRank, members: a.userCount, favourites: a.favoritesCount,
        chapters: a.chapterCount, volumes: a.volumeCount}),
    };
  });
}

const page = (params, p) => request(`${API}/manga?${params}&${INCLUDE}&page%5Blimit%5D=${LIMIT}&page%5Boffset%5D=${(p - 1) * LIMIT}`)
  .then(d => ({manga: toItems(d), hasNextPage: Boolean(d.links?.next)}));

export default {
  id: "kitsu", name: "Kitsu",
  getPopular: (p) => page("sort=popularityRank", p),
  getLatest: (p) => page("sort=-startDate&filter%5Bstatus%5D=current", p),
  search: (text, p) => page(`filter%5Btext%5D=${encodeURIComponent(text)}`, p),
  getDetails: (id) => request(`${API}/manga/${encodeURIComponent(id)}?include=categories,staff.person&fields%5Bcategories%5D=title`)
    .then(d => toItems(d)[0]),
};
