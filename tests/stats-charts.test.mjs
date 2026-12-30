import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TYPES } from "../lib/stats.mjs";
import { overviewCharts, typeCharts, yearCharts } from "../lib/stats-charts.mjs";

const counts = Object.fromEntries(TYPES.map(({ key }, index) => [key, index]));
const LABELS = TYPES.map(({ label }) => label);

test("charts by type list every type in the order of TYPES, zeros included", () => {
  const { "stats-years": years } = overviewCharts({ perYear: [{ year: 2026, counts }], types: [], weekdays: [] });
  const { "stats-months": months } = yearCharts({ year: 2026, perMonth: Array(12).fill(counts) });
  for (const { data } of [years, months]) assert.deepEqual(Object.keys(data[0]), ["label", ...LABELS]);
  assert.equal(years.data[0].Notes, 0);
  assert.equal(months.data.length, 12);
  assert.equal(months.data[11].label, "Dec");
});

test("a type's own chart has one series, named after it", () => {
  const { "stats-years": chart } = typeCharts({ label: "Likes", perYear: [{ year: 2026, count: 5 }] });
  assert.deepEqual(chart.data, [{ label: "2026", Likes: 5 }]);
});

test("the stylesheet gives out the type colours in the order of TYPES", () => {
  const css = readFileSync(new URL("../css/tailwind.css", import.meta.url), "utf8");
  const order = [...css.matchAll(/--chart-color-(\d): var\(--stats-(\w+)\);/g)]
    .filter(([, , key]) => key !== "color").map(([, , key]) => key);
  assert.deepEqual(order, TYPES.map(({ key }) => key));
});
