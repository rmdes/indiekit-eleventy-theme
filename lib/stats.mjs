/**
 * Numbers for the /stats/ pages: what was published, and when.
 *
 * Plain data in, plain data out. It knows nothing about Eleventy or about how
 * the charts are drawn (lib/stats-charts.mjs does that).
 */
import { buildCategoryIndex } from "./categories.mjs";

/** Every post type, in the order the charts list them. */
export const TYPES = [
  { key: "notes", label: "Notes" },
  { key: "articles", label: "Articles" },
  { key: "photos", label: "Photos" },
  { key: "bookmarks", label: "Bookmarks" },
  { key: "likes", label: "Likes" },
  { key: "replies", label: "Replies" },
  { key: "reposts", label: "Reposts" },
];

/** A year, a type or a whole site with fewer posts gets no page. */
export const MIN_POSTS = 10;

const TOP = 10;
const DAY_MS = 86_400_000;
const FOLDER_TYPES = new Set(["notes", "articles", "photos"]);

/** The address a repost, like, bookmark or reply points to, by type. */
const TARGETS = [
  ["reposts", (data) => data.repostOf ?? data.repost_of],
  ["likes", (data) => data.likeOf ?? data.like_of],
  ["bookmarks", (data) => data.bookmarkOf ?? data.bookmark_of],
  ["replies", (data) => data.inReplyTo ?? data.in_reply_to],
];

/**
 * The one type a post counts under, or null for pages and unknown content.
 * A note that replies to something is a reply.
 */
export function typeOf(post) {
  const data = post.data ?? {};
  const match = TARGETS.find(([, target]) => target(data));
  if (match) return match[0];
  const folder = /(?:^|\/)content\/([^/]+)\//.exec(post.inputPath ?? "")?.[1];
  return FOLDER_TYPES.has(folder) ? folder : null;
}

/** Host a post links to, without `www.`; null when none, invalid or our own. */
function targetHost(post, ownHost) {
  for (const [, target] of TARGETS) {
    const value = [target(post.data ?? {})].flat()[0];
    if (!value) continue;
    try {
      const host = new URL(value).hostname.replace(/^www\./, "");
      return host && host !== ownHost ? host : null;
    } catch {
      return null;
    }
  }
  return null;
}

/** Most first; ties by name, so the same content always gives the same page. */
const byCount = (a, b) => b.count - a.count || a.name.localeCompare(b.name);

function topCategories(posts) {
  return buildCategoryIndex(posts, { feedPostLimit: 0 })
    .map(({ name, slug, count }) => ({ name, slug, count }))
    .sort(byCount)
    .slice(0, TOP);
}

function topSites(posts, ownHost) {
  const counts = new Map();
  for (const post of posts) {
    const host = targetHost(post, ownHost);
    if (host) counts.set(host, (counts.get(host) ?? 0) + 1);
  }
  return [...counts].map(([name, count]) => ({ name, count })).sort(byCount).slice(0, TOP);
}

/** Posts per type: { notes: 3, articles: 0, … }, always with every type. */
function countTypes(entries) {
  const counts = Object.fromEntries(TYPES.map(({ key }) => [key, 0]));
  for (const { type } of entries) counts[type] += 1;
  return counts;
}

/** Day number in local time, like the activity graph; consecutive days differ by 1. */
const dayNumber = (date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;

function longestStreak(days) {
  let longest = 0;
  let current = 0;
  let previous;
  for (const day of [...days].sort((a, b) => a - b)) {
    current = day === previous + 1 ? current + 1 : 1;
    longest = Math.max(longest, current);
    previous = day;
  }
  return longest;
}

/** The key with the highest count; the earliest one on a tie. */
function busiest(entries, keyOf) {
  const counts = new Map();
  for (const entry of entries) counts.set(keyOf(entry), (counts.get(keyOf(entry)) ?? 0) + 1);
  const [key, count] = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  return { key, count };
}

const isUpTo = (date, today) =>
  date.getMonth() < today.getMonth() ||
  (date.getMonth() === today.getMonth() && date.getDate() <= today.getDate());

/** Difference with the year before; for the current year, over the same period. */
function changeFrom(entries, previous, year, today) {
  const partial = year === today.getFullYear();
  const before = partial ? previous.filter(({ date }) => isUpTo(date, today)) : previous;
  if (before.length === 0) return null;
  return { year: year - 1, partial, before: before.length, difference: entries.length - before.length };
}

/**
 * @param {Array} posts - Eleventy collection items: { date, inputPath, url, data }
 * @param {object} options
 * @param {Date} options.today
 * @param {string} options.siteUrl
 * @returns {{overview: object, years: object[], types: object[]}|null}
 *   null when the site has too few posts for stats
 */
export function computeStats(posts, { today, siteUrl }) {
  const ownHost = new URL(siteUrl).hostname.replace(/^www\./, "");
  const entries = posts
    .map((post) => ({ post, type: typeOf(post), date: new Date(post.date) }))
    .filter(({ type, date }) => type && !Number.isNaN(date.getTime()))
    .sort((a, b) => a.date - b.date);
  if (entries.length < MIN_POSTS) return null;

  const postsOf = (list) => list.map(({ post }) => post);
  const byYear = Map.groupBy(entries, ({ date }) => date.getFullYear());
  const byType = Map.groupBy(entries, ({ type }) => type);
  const firstYear = Math.min(...byYear.keys());
  const lastYear = Math.max(...byYear.keys());
  // Every year in the range, so that a silent year shows as a gap
  const range = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => firstYear + index);

  const yearPages = [...byYear.keys()].filter((year) => byYear.get(year).length >= MIN_POSTS).sort((a, b) => b - a);
  const days = new Set(entries.map(({ date }) => dayNumber(date)));
  const weekdays = Array(7).fill(0); // Monday first
  for (const { date } of entries) weekdays[(date.getDay() + 6) % 7] += 1;

  const overview = {
    total: entries.length,
    yearsActive: byYear.size,
    activeDays: days.size,
    longestStreak: longestStreak(days),
    weekdays,
    perYear: range.map((year) => ({ year, counts: countTypes(byYear.get(year) ?? []) })),
    years: [...byYear.keys()].sort((a, b) => b - a)
      .map((year) => ({ year, count: byYear.get(year).length, hasPage: yearPages.includes(year) })),
    types: TYPES.map(({ key, label }) => {
      const count = byType.get(key)?.length ?? 0;
      return { key, label, count, hasPage: count >= MIN_POSTS };
    }),
    categories: topCategories(postsOf(entries)),
    sites: topSites(postsOf(entries), ownHost),
  };

  const years = yearPages.map((year, index) => {
    const list = byYear.get(year);
    const day = busiest(list, ({ date }) => dayNumber(date));
    const month = busiest(list, ({ date }) => date.getMonth());
    return {
      year,
      total: list.length,
      change: changeFrom(list, byYear.get(year - 1) ?? [], year, today),
      perMonth: Array.from({ length: 12 }, (_, m) => countTypes(list.filter(({ date }) => date.getMonth() === m))),
      busiestDay: { date: new Date(day.key * DAY_MS).toISOString().slice(0, 10), count: day.count },
      busiestMonth: { month: month.key, count: month.count },
      categories: topCategories(postsOf(list)),
      next: yearPages[index - 1] ?? null,
      previous: yearPages[index + 1] ?? null,
      posts: postsOf(list),
    };
  });

  const types = overview.types.filter(({ hasPage }) => hasPage).map(({ key, label, count }) => {
    const list = byType.get(key);
    return {
      key,
      label,
      total: count,
      first: list[0].post,
      latest: list.at(-1).post,
      perYear: range.map((year) => ({ year, count: list.filter(({ date }) => date.getFullYear() === year).length })),
      categories: topCategories(postsOf(list)),
      sites: topSites(postsOf(list), ownHost),
      posts: postsOf(list),
    };
  });

  return { overview, years, types };
}
