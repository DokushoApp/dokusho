// AniList (graphql.anilist.co, read-only): one GraphQL query per page.
import {clean, request, stats, status} from "./common.js";

const FIELDS = `id title{romaji english native} synonyms coverImage{extraLarge large} description(asHtml:false) genres
  tags{name rank isMediaSpoiler} status startDate{year} popularity isAdult siteUrl
  averageScore favourites chapters volumes rankings{rank type allTime}
  staff(perPage:4,sort:RELEVANCE){edges{role node{name{full}}}}`;
const PAGE = `query($page:Int,$sort:[MediaSort],$search:String,$status:MediaStatus,$after:FuzzyDateInt){Page(page:$page,perPage:30){pageInfo{hasNextPage}
  media(type:MANGA,sort:$sort,search:$search,status:$status,startDate_greater:$after){${FIELDS}}}}`;
const ONE = `query($id:Int){Media(id:$id,type:MANGA){${FIELDS}}}`;

const ask = (query, variables) => request("https://graphql.anilist.co", {method: "POST", body: {query, variables}}).then(r => r.data);

export const toItem = (m) => ({
  source_id: "db:anilist", id: String(m.id),
  title: m.title.english || m.title.romaji || m.title.native,
  altTitles: [m.title.romaji, m.title.english, m.title.native, ...(m.synonyms ?? [])].filter(Boolean),
  cover: m.coverImage?.extraLarge || m.coverImage?.large,
  description: clean(m.description),
  // Genres plus the tags most voters agree on, without spoilers.
  tags: [...(m.genres ?? []), ...(m.tags ?? []).filter(t => t.rank >= 60 && !t.isMediaSpoiler).map(t => t.name)],
  authors: (m.staff?.edges ?? []).filter(e => /story|art/i.test(e.role)).map(e => e.node.name.full),
  status: status(m.status), year: m.startDate?.year ?? null, popularity: m.popularity ?? 0,
  nsfw: Boolean(m.isAdult), url: m.siteUrl,
  stats: stats({score: m.averageScore / 10, rank: m.rankings?.find(r => r.type === 'RATED' && r.allTime)?.rank,
    members: m.popularity, favourites: m.favourites, chapters: m.chapters, volumes: m.volumes}),
});

const page = (variables) => ask(PAGE, variables).then(d => ({manga: d.Page.media.map(toItem), hasNextPage: d.Page.pageInfo.hasNextPage}));

export default {
  id: "anilist", name: "AniList",
  getPopular: (p) => page({page: p, sort: ["POPULARITY_DESC"]}),
  getLatest: (p) => page({page: p, sort: ["START_DATE_DESC"], status: "RELEASING", after: 10000}), // after: drops undated entries
  search: (text, p) => page({page: p, search: text, sort: ["SEARCH_MATCH"]}),
  getDetails: (id) => ask(ONE, {id: Number(id)}).then(d => toItem(d.Media)),
};
