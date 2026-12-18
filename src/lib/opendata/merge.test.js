import {test} from "node:test";
import assert from "node:assert/strict";
import {exactMatch, mergeSeries, normalTitle} from "./merge.js";

const a = (id, title, extra = {}) => ({source_id: "db:anilist", id, title, tags: [], ...extra});
const k = (id, title, extra = {}) => ({source_id: "db:kitsu", id, title, tags: [], ...extra});

test("normalises titles", () => {
  assert.equal(normalTitle("Kimetsu no Yaiba!"), "kimetsu no yaiba");
  assert.equal(normalTitle("Pokémon"), "pokemon");
});

test("same series in two databases joins, tags unite", () => {
  const out = mergeSeries([
    [a("1", "Berserk", {year: 1989, tags: ["Action", "Horror"], description: ""})],
    [k("8", "Berserk", {year: 1989, tags: ["horror", "Demon"], description: "Guts…"})],
  ]);
  assert.equal(out.length, 1);
  assert.deepEqual(out[0].tags, ["Action", "Horror", "Demon"]);
  assert.equal(out[0].description, "Guts…");
  assert.deepEqual(out[0].dbs.map(d => d.db), ["anilist", "kitsu"]);
  assert.equal(out[0].source_id, "db:anilist");
});

test("alt titles match, different years don't", () => {
  const out = mergeSeries([
    [a("1", "Attack on Titan", {altTitles: ["Shingeki no Kyojin"], year: 2009}), a("2", "Monster", {year: 1994})],
    [k("3", "Shingeki no Kyojin", {year: 2009}), k("4", "Monster", {year: 2021})],
  ]);
  assert.deepEqual(out.map(m => m.title), ["Attack on Titan", "Monster", "Monster"]);
  assert.equal(out[0].dbs.length, 2);
});

test("takes the lists in turns", () => {
  const out = mergeSeries([[a("1", "A"), a("2", "B")], [k("3", "C")]]);
  assert.deepEqual(out.map(m => m.title), ["A", "C", "B"]);
});

test("one database's two entries never merge with each other", () => {
  assert.equal(mergeSeries([[a("1", "X"), a("2", "X")]]).length, 2);
});

test("one exact title links; none or several don't", () => {
  const r = [{id: "1", titles: ["Berserk"]}, {id: "2", titles: ["Berserk: The Prototype"]}];
  assert.equal(exactMatch(r, "BERSERK")?.id, "1");
  assert.equal(exactMatch(r, "Guts"), null);
  assert.equal(exactMatch([...r, {id: "3", titles: [null, "berserk"]}], "Berserk"), null);
});
