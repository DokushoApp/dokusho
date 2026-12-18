import test from "node:test";
import assert from "node:assert/strict";
import {describe, matches, parseQuery, sourcesOf, terms} from "./query.js";

test("splits words, filters, sort and like", () => {
  const q = parseQuery('dungeon chef tag:"slice of life" -tag:harem,ecchi year:>2019 sort:match like:"Frieren" foo:bar');
  assert.equal(q.words, "dungeon chef foo:bar");
  assert.equal(q.sort, "match");
  assert.equal(q.like, "frieren");
  assert.deepEqual(q.filters.map(f => [f.key, f.neg, f.op, f.values]), [
    ["tag", false, "=", ["slice of life"]],
    ["tag", true, "=", ["harem", "ecchi"]],
    ["year", false, ">", ["2019"]],
    ["like", false, "=", ["frieren"]],
  ]);
  assert.deepEqual(terms('a "b c" tag:"x y"'), ["a", '"b c"', 'tag:"x y"']);
  assert.equal(parseQuery("tag:").filters.length, 0);
});

const ctx = {state: (m) => ({read: m.id === "r", library: m.id === "l", favourite: false}), lang: () => "en", now: 10 * 86400e3};
const run = (q, m) => matches(m, parseQuery(q).filters, ctx);

test("filters run on known facts; unknown facts fail positives, pass negatives", () => {
  const m = {id: "1", source_id: "md", title: "Frieren", tags: ["Fantasy", "Slice of Life"], status: "ongoing", year: 2020, chapters: 120, authors: ["Yamada Kanehito"], first_seen: 9 * 86400e3};
  assert.ok(run('tag:fantasy tag:"slice of life" -tag:harem status:ongoing,hiatus year:>2019 chapters:>=120 author:yamada lang:en is:unread is:new', m));
  assert.ok(!run("tag:romance", m));
  assert.ok(!run("-tag:fantasy", m));
  assert.ok(!run("year:<2020", m));
  assert.ok(!run('like:"frieren"', m), "like never shows the series itself");
  const bare = {id: "2", source_id: "md", title: "X"};
  assert.ok(!run("tag:fantasy", bare));
  assert.ok(run("-tag:fantasy -year:>2000", bare));
  assert.ok(run("is:read", {id: "r"}) && !run("-is:library", {id: "l"}));
});

test("in: picks sources by id or name", () => {
  const ext = [{id: "mangadex", name: "MangaDex"}, {id: "en.weeb", name: "Weeb Central"}];
  assert.deepEqual(sourcesOf(parseQuery("in:weebcentral").filters, ext).map(e => e.id), ["en.weeb"]);
  assert.deepEqual(sourcesOf(parseQuery("-in:mangadex").filters, ext).map(e => e.id), ["en.weeb"]);
  assert.equal(sourcesOf(parseQuery("in:all").filters, ext).length, 2);
  assert.equal(sourcesOf([], ext).length, 2);
});

test("chips read in plain words", () => {
  const names = {mangadex: "MangaDex"};
  const d = (raw) => describe(raw, id => names[id] ?? id);
  assert.deepEqual(["sort:match", "-is:read", "-is:library", 'tag:"slice of life"', "-tag:harem,ecchi", "in:mangadex",
    "status:ongoing", "year:>2019", "chapters:>=50", "author:oda", 'like:"frieren"', "is:new", "sort:nope", "words"].map(d),
  ["Best match", "Not read", "Not in library", "Slice of life", "No Harem or Ecchi", "MangaDex",
    "Ongoing", "After 2019", "At least 50 chapters", "By Oda", "Like Frieren", "New this week", "sort:nope", "words"]);
});
