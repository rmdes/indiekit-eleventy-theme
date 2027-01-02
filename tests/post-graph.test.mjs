import { test } from "node:test";
import assert from "node:assert/strict";
import { countByDay, renderPostGraph } from "../lib/post-graph.mjs";

const at = (...parts) => ({ date: new Date(...parts) }); // local time, like Eleventy's post.date
const count = (html, text) => html.split(text).length - 1;

test("counts several posts on one day together", () => {
  assert.equal(countByDay([at(2026, 0, 5, 9), at(2026, 0, 5, 23, 59)]).get(2026).get(5), 2);
});

test("a year has one square per day, leap years included", () => {
  assert.equal(count(renderPostGraph([at(2026, 5, 1)]), 'class="epg__box"'), 364); // + 1 highlighted
  assert.equal(count(renderPostGraph([at(2024, 5, 1)]), 'class="epg__box"'), 365);
});

test("1 January and 31 December land on the first and last square", () => {
  const html = renderPostGraph([at(2024, 0, 1), at(2024, 11, 31, 23)]);
  assert.match(html, /title="Jan 1, 2024: 1 post"/);
  assert.match(html, /title="Dec 31, 2024: 1 post"><\/div><\/div><\/div>$/);
});

test("the first week is padded so that rows start on Monday", () => {
  assert.equal(count(renderPostGraph([at(2026, 5, 1)]), 'epg__box--empty"'), 3); // 2026 starts on a Thursday
  assert.equal(count(renderPostGraph([at(2024, 5, 1)]), 'epg__box--empty"'), 0); // 2024 on a Monday
});

test("limit, only and newest first", () => {
  const posts = [2023, 2025, 2024, 2026].map((year) => at(year, 3, 1));
  const years = (options) => [...renderPostGraph(posts, options).matchAll(/__year">(\d+)/g)].map((m) => +m[1]);
  assert.deepEqual(years(), [2026, 2025]);
  assert.deepEqual(years({ limit: 0 }), [2026, 2025, 2024, 2023]);
  assert.deepEqual(years({ only: ["2023", 2024] }), [2024, 2023]);
  // Site-Config stores the years as the owner typed them
  assert.deepEqual(years({ only: "2026, 2023" }), [2026, 2023]);
  assert.deepEqual(years({ only: " " }), [2026, 2025]);
});

test("a prefix keeps two graphs on one page apart", () => {
  const html = renderPostGraph([at(2026, 0, 1)], { prefix: "ai", noLabels: true });
  assert.match(html, /class="ai-epg__box ai-epg__level1"/);
  assert.doesNotMatch(html, /[^-]epg__|__year">/);
});

test("busier days get a stronger shade, on one scale for the whole graph", () => {
  // Days with 1, 2, 3 and 9 posts, spread over two years
  const days = [[2025, 1, 1], [2025, 2, 2], [2026, 1, 3], [2026, 2, 9]];
  const html = renderPostGraph(days.flatMap(([year, month, n]) => Array(n).fill(at(year, month, 1))));
  const levels = [...html.matchAll(/level(\d)" title="[^:]+: (\d+) post/g)].map((m) => `${m[2]}:${m[1]}`).sort();
  assert.deepEqual(levels, ["1:1", "2:2", "3:3", "9:4"]);
});

test("when every day has the same number of posts, all get the lightest shade", () => {
  const html = renderPostGraph([at(2026, 1, 1), at(2026, 1, 2), at(2026, 1, 3)]);
  assert.equal(count(html, 'epg__level1" title'), 3);
});
