/**
 * Posting activity graph: one square per day, in a stronger shade the more
 * posts it has.
 * Plain HTML and CSS, no client-side JavaScript.
 *
 * Used through the `postGraph` shortcode:
 *   {% postGraph collections.posts, { limit: 0 } %}
 *
 * Derived from @rknightuk/eleventy-plugin-post-graph 1.0.8 by Robb Knight
 * (https://rknight.me), ISC licence. That package depends on a full copy of
 * Eleventy 2, which is why the code lives here.
 *
 *   Copyright (c) Robb Knight
 *
 *   Permission to use, copy, modify, and/or distribute this software for any
 *   purpose with or without fee is hereby granted, provided that the above
 *   copyright notice and this permission notice appear in all copies.
 *
 *   THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
 *   WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
 *   MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY
 *   SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
 *   WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION
 *   OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN
 *   CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
 */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;

const DEFAULTS = {
  prefix: "", // set one per graph when a page shows several with different colours
  limit: 2, // newest years to show; 0 = all
  only: null, // or exactly these years: [2025, 2026], or "2025, 2026" as typed in Site-Config
  noLabels: false, // hide the year and month names
  boxColorLight: "#e7e5e4", // a day without posts
  boxColorDark: "#292524",
  levelsLight: ["#fde68a", "#fbbf24", "#d97706", "#92400e"], // fewest to most posts
  levelsDark: ["#78350f", "#b45309", "#f59e0b", "#fde68a"],
};

/** Count posts per day: Map of year → Map of day of the year (from 1) → count. */
export function countByDay(posts) {
  const years = new Map();
  for (const post of posts) {
    const date = new Date(post.date);
    const year = date.getFullYear();
    const day = (Date.UTC(year, date.getMonth(), date.getDate()) - Date.UTC(year, 0, 1)) / DAY_MS + 1;
    if (!years.has(year)) years.set(year, new Map());
    const days = years.get(year);
    days.set(day, (days.get(day) ?? 0) + 1);
  }
  return years;
}

/**
 * Which shade (1 to 4) a day gets: the quarter it falls in among the days that
 * have posts. Relative, so it suits both quiet and busy sites.
 */
function shadeScale(dayCounts) {
  const sorted = [...dayCounts].sort((a, b) => a - b);
  const limits = [0.25, 0.5, 0.75].map((part) => sorted[Math.ceil(sorted.length * part) - 1]);
  return (count) => 1 + limits.filter((limit) => count > limit).length;
}

function styles(p, options) {
  const colors = (box, levels) =>
    [`--${p}-box: ${box};`, ...levels.map((color, index) => `--${p}-level${index + 1}: ${color};`)].join(" ");
  return `<style>
:root { ${colors(options.boxColorLight, options.levelsLight)} }
.dark { ${colors(options.boxColorDark, options.levelsDark)} }
.${p} { margin: 20px 0; font-size: 0.8em; }
.${p}__year { text-align: center; font-weight: bold; margin-bottom: 10px; }
.${p}__months { display: flex; justify-content: space-between; margin-bottom: 10px; }
@media (max-width: 410px) { .${p}__months { display: none; } }
.${p}__squares { display: grid; grid-template-rows: repeat(7, 1fr); grid-auto-flow: column; margin-bottom: 10px; grid-gap: 2px; }
.${p}__box { aspect-ratio: 1 / 1; background: var(--${p}-box); }
.${p}__box--empty { background: none; }
${[1, 2, 3, 4].map((level) => `.${p}__level${level} { background: var(--${p}-level${level}); }`).join("\n")}
</style>`;
}

function yearGraph(p, year, days, shade, noLabels) {
  const start = Date.UTC(year, 0, 1);
  const length = (Date.UTC(year + 1, 0, 1) - start) / DAY_MS;
  const offset = (new Date(start).getUTCDay() + 6) % 7; // weeks start on Monday
  const boxes = `<div class="${p}__box ${p}__box--empty"></div>`.repeat(offset)
    + Array.from({ length }, (_, index) => {
      const count = days.get(index + 1);
      if (!count) return `<div class="${p}__box"></div>`;
      const date = new Date(start + index * DAY_MS);
      const title = `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${year}: ${count} ${count === 1 ? "post" : "posts"}`;
      return `<div class="${p}__box ${p}__level${shade(count)}" title="${title}"></div>`;
    }).join("");
  const labels = noLabels ? "" : `<div class="${p}__year">${year}</div><div class="${p}__months">${
    MONTHS.map((month) => `<div>${month}</div>`).join("")}</div>`;
  return `<div class="${p}">${labels}<div class="${p}__squares">${boxes}</div></div>`;
}

/**
 * @param {Array<{date: Date|string}>} posts
 * @param {Partial<typeof DEFAULTS>} [overrides]
 * @returns {string} HTML, newest year first
 */
export function renderPostGraph(posts, overrides = {}) {
  const options = { ...DEFAULTS, ...overrides };
  const p = options.prefix ? `${options.prefix}-epg` : "epg";
  const counts = countByDay(posts);
  let years = [...counts.keys()].sort((a, b) => b - a);
  const only = String(options.only ?? "").match(/\d+/g)?.map(Number);
  if (only) years = years.filter((year) => only.includes(year));
  if (options.limit > 0) years = years.slice(0, options.limit);
  // One scale for all the years shown, so their shades can be compared
  const shade = shadeScale(years.flatMap((year) => [...counts.get(year).values()]));
  return styles(p, options)
    + years.map((year) => yearGraph(p, year, counts.get(year), shade, options.noLabels)).join("");
}
