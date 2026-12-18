import test from "node:test";
import assert from "node:assert/strict";
import {buildTaste, likeTaste, mixSources, roundRobin, score} from "./taste.js";

const now = Date.parse("2026-12-17T00:00:00Z");
const daysAgo = (d) => new Date(now - d * 86400e3).toISOString();
const series = new Map([
  ["md:frieren", {id: "frieren", source_id: "md", title: "Frieren", tags: ["Fantasy", "Slice of Life", "Adventure"], authors: ["Yamada"]}],
  ["md:old", {id: "old", source_id: "md", title: "Old Action", tags: ["Action"]}],
  ["md:try", {id: "try", source_id: "md", title: "Tried Harem", tags: ["Harem", "Romance"]}],
]);
const history = [
  ...Array.from({length: 16}, (_, i) => ({manga: {id: "frieren", source_id: "md", title: "Frieren"}, chapter: {id: `c${i}`}, at: daysAgo(2)})),
  ...Array.from({length: 16}, (_, i) => ({manga: {id: "old", source_id: "md", title: "Old Action"}, chapter: {id: `o${i}`}, at: daysAgo(240)})),
  {manga: {id: "try", source_id: "md", title: "Tried Harem"}, chapter: {id: "t1"}, at: daysAgo(45)},
];

test("recent reading outweighs old; dropped series count against their tags", () => {
  const taste = buildTaste({series, history, library: [{id: "frieren", source_id: "md", favourite: true}], now});
  const w = (t) => taste.tags.get(t)?.weight ?? 0;
  assert.ok(w("fantasy") > 5 * w("action"), `${w("fantasy")} vs ${w("action")}`);
  assert.ok(w("harem") < 0);
  assert.equal(taste.count, 3);
});

test("scores, reasons and the user's edits", () => {
  const taste = buildTaste({series, history, now});
  const near = score({id: "x", source_id: "wc", title: "Witch Hat", tags: ["Fantasy", "Adventure"]}, taste);
  const far = score({id: "y", source_id: "wc", title: "Fist", tags: ["Action"]}, taste);
  assert.ok(near.pct > far.pct);
  assert.equal(near.why, "Because you read Frieren");
  assert.equal(score({id: "z", source_id: "wc", tags: ["Drama"], authors: ["yamada"]}, taste).why, "Same author as Frieren");

  const edited = buildTaste({series, history, now, edits: {tags: {Action: "boost", Fantasy: "mute"}}});
  assert.equal(score({id: "x", source_id: "wc", tags: ["Fantasy"]}, edited), null, "muted tags leave the list");
  assert.ok(score({id: "y", source_id: "wc", tags: ["Action"]}, edited).pct >= 50);
});

test("new users score by rank only; like: uses one series", () => {
  const empty = buildTaste({now});
  assert.equal(score({id: "a", source_id: "md", tags: ["Action"]}, empty, 1).pct, 5);
  const like = likeTaste(series.get("md:frieren"));
  assert.ok(score({id: "b", source_id: "wc", tags: ["Fantasy", "Slice of Life"]}, like).pct > 50);
});

test("no more than 3 in a row from a source; round robin", () => {
  const items = ["a", "a", "a", "a", "a", "b", "b"].map((source_id, i) => ({source_id, i}));
  assert.deepEqual(mixSources(items).map(x => x.source_id).join(""), "aaabaab");
  assert.deepEqual(roundRobin([[1, 2, 3], [4], [5, 6]]), [1, 4, 5, 2, 6, 3]);
});
