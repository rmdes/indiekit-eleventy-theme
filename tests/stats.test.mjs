import { test } from "node:test";
import assert from "node:assert/strict";
import { computeStats, MIN_POSTS, TYPES, typeOf } from "../lib/stats.mjs";

const OPTIONS = { today: new Date(2026, 5, 15), siteUrl: "https://example.com" };
const sum = (numbers) => numbers.reduce((total, number) => total + number, 0);

/** A post of ours on a local date, e.g. post("2026-03-01", { likeOf: "https://…" }) */
function post(day, data = {}, folder = "notes") {
  const [year, month, date] = day.split("-").map(Number);
  return { date: new Date(year, month - 1, date, 12), inputPath: `./content/${folder}/${day}.md`, url: `/${folder}/${day}/`, data };
}
const many = (count, ...args) => Array.from({ length: count }, () => post(...args));

test("a post has one type: what it points to first, then its folder", () => {
  assert.equal(typeOf(post("2026-01-01")), "notes");
  assert.equal(typeOf(post("2026-01-01", {}, "articles")), "articles");
  assert.equal(typeOf(post("2026-01-01", { inReplyTo: "https://a.org" })), "replies");
  assert.equal(typeOf(post("2026-01-01", { in_reply_to: "https://a.org" })), "replies");
  assert.equal(typeOf(post("2026-01-01", { repostOf: "https://a.org", inReplyTo: "https://a.org" })), "reposts");
  assert.equal(typeOf(post("2026-01-01", {}, "pages")), null);
});

test("nothing below the minimum, stats from the minimum on", () => {
  assert.equal(computeStats([], OPTIONS), null);
  assert.equal(computeStats(many(MIN_POSTS - 1, "2026-01-01"), OPTIONS), null);
  assert.equal(computeStats(many(MIN_POSTS, "2026-01-01"), OPTIONS).overview.total, MIN_POSTS);
});

test("slash pages do not count towards the minimum or the total", () => {
  assert.equal(computeStats([...many(9, "2026-01-01"), post("2026-01-01", {}, "pages")], OPTIONS), null);
});

test("a quiet year or rare type is listed without a page", () => {
  const { overview, years, types } = computeStats(
    [...many(10, "2026-01-01"), ...many(9, "2024-01-01", { likeOf: "https://a.org" })], OPTIONS);
  assert.deepEqual(overview.years, [
    { year: 2026, count: 10, hasPage: true },
    { year: 2024, count: 9, hasPage: false },
  ]);
  assert.deepEqual(years.map(({ year }) => year), [2026]);
  assert.deepEqual(types.map(({ key }) => key), ["notes"]);
});

test("a year without posts shows as a gap, and is not counted as active", () => {
  const { overview } = computeStats([...many(10, "2024-01-01"), ...many(10, "2026-01-01")], OPTIONS);
  assert.deepEqual(overview.perYear.map(({ year, counts }) => [year, counts.notes]), [[2024, 10], [2025, 0], [2026, 10]]);
  assert.equal(overview.yearsActive, 2);
});

test("totals add up, whichever way they are cut", () => {
  const posts = [
    ...many(12, "2025-03-01"), ...many(11, "2026-02-01", { likeOf: "https://a.org" }),
    ...many(3, "2026-02-02", { bookmarkOf: "https://b.org" }), ...many(2, "2024-12-31", {}, "articles"),
  ];
  const { overview, years } = computeStats(posts, OPTIONS);
  assert.equal(overview.total, 28);
  assert.equal(sum(overview.types.map(({ count }) => count)), 28);
  assert.equal(sum(overview.years.map(({ count }) => count)), 28);
  assert.equal(sum(overview.weekdays), 28);
  assert.equal(sum(overview.perYear.flatMap(({ counts }) => Object.values(counts))), 28);
  for (const { total, perMonth } of years) {
    assert.equal(perMonth.length, 12);
    assert.equal(sum(perMonth.flatMap((counts) => Object.values(counts))), total);
  }
});

test("every count lists all types in the same order", () => {
  const { overview } = computeStats(many(10, "2026-01-01"), OPTIONS);
  assert.deepEqual(Object.keys(overview.perYear[0].counts), TYPES.map(({ key }) => key));
});

test("the longest streak runs across New Year and 29 February", () => {
  const winter = ["2025-12-30", "2025-12-31", "2026-01-01", "2026-01-02"];
  const leap = ["2024-02-27", "2024-02-28", "2024-02-29", "2024-03-01", "2024-03-02"];
  const streak = (days) => computeStats([...days.map((day) => post(day)), ...many(10, "2020-01-01")], OPTIONS).overview.longestStreak;
  assert.equal(streak(winter), 4);
  assert.equal(streak(leap), 5);
  assert.equal(streak(["2026-01-01", "2026-01-01", "2026-01-03"]), 1);
});

test("weeks start on Monday", () => {
  const { overview } = computeStats([...many(10, "2026-06-01"), post("2026-06-07")], OPTIONS); // Monday, Sunday
  assert.deepEqual(overview.weekdays, [10, 0, 0, 0, 0, 0, 1]);
});

test("the current year is compared with the same period, past years in full", () => {
  const posts = [
    ...many(20, "2026-06-01"), ...many(12, "2025-06-15"), ...many(5, "2025-06-16"), ...many(10, "2024-12-31"),
  ];
  const [now, last, first] = computeStats(posts, OPTIONS).years;
  assert.deepEqual(now.change, { year: 2025, partial: true, before: 12, difference: 8 });
  assert.deepEqual(last.change, { year: 2024, partial: false, before: 10, difference: 7 });
  assert.equal(first.change, null);
});

test("busiest day and month; the earliest one on a tie", () => {
  const { years } = computeStats([...many(4, "2026-03-05"), ...many(4, "2026-01-09"), ...many(3, "2026-03-06")], OPTIONS);
  assert.deepEqual(years[0].busiestDay, { date: "2026-01-09", count: 4 });
  assert.deepEqual(years[0].busiestMonth, { month: 2, count: 7 });
});

test("previous and next skip years without a page", () => {
  const { years } = computeStats([...many(10, "2026-01-01"), post("2025-01-01"), ...many(10, "2024-01-01")], OPTIONS);
  assert.deepEqual(years.map(({ year, previous, next }) => [year, previous, next]), [[2026, 2024, null], [2024, null, 2026]]);
});

test("categories are grouped whatever their case, and cut at ten", () => {
  const posts = [post("2026-01-01", { category: "Politics" }), post("2026-01-01", { category: ["politics", "web"] }),
    ...Array.from({ length: 12 }, (_, index) => post("2026-01-01", { category: `c${index + 10}` }))];
  const { categories } = computeStats(posts, OPTIONS).overview;
  assert.equal(categories.length, 10);
  assert.deepEqual(categories[0], { name: "Politics", slug: "politics", count: 2 });
  assert.deepEqual(categories.slice(1, 4).map(({ name }) => name), ["c10", "c11", "c12"]);
});

test("sites linked to leave out www, our own and broken addresses", () => {
  const posts = [
    post("2026-01-01", { likeOf: "https://www.a.org/1" }), post("2026-01-01", { bookmarkOf: "https://a.org/2" }),
    post("2026-01-01", { inReplyTo: "https://example.com/mine" }), post("2026-01-01", { repostOf: "not an address" }),
    ...many(10, "2026-01-01"),
  ];
  assert.deepEqual(computeStats(posts, OPTIONS).overview.sites, [{ name: "a.org", count: 2 }]);
});

test("a type knows its first and latest post, whatever order they come in", () => {
  const posts = [post("2026-02-01"), post("2020-01-01"), ...many(9, "2023-01-01")];
  const [notes] = computeStats(posts, OPTIONS).types;
  assert.equal(notes.first.url, "/notes/2020-01-01/");
  assert.equal(notes.latest.url, "/notes/2026-02-01/");
});
