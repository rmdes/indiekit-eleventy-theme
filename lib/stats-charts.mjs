/**
 * Chart settings for the /stats/ pages, from the numbers of lib/stats.mjs.
 * The only file that knows the format of eleventy-plugin-uncharted.
 *
 * Uncharted gives out colours by position, so charts by type always list every
 * type, in the order of TYPES. css/tailwind.css has the colours in that order.
 */
import { TYPES } from "./stats.mjs";

export const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** { notes: 3, … } → { label, Notes: 3, … } */
const typesRow = (label, counts) =>
  ({ label: String(label), ...Object.fromEntries(TYPES.map(({ key, label: name }) => [name, counts[key]])) });

export function overviewCharts({ perYear, types, weekdays }) {
  return {
    "stats-years": {
      type: "stacked-column",
      title: "Posts per year",
      data: perYear.map(({ year, counts }) => typesRow(year, counts)),
    },
    "stats-types": {
      type: "donut",
      title: "Share of each type",
      showPercentages: true,
      data: types.map(({ label, count }) => ({ label, value: count })),
    },
    "stats-weekdays": {
      type: "stacked-column",
      title: "Posts per weekday",
      data: weekdays.map((count, index) => ({ label: WEEKDAYS[index], Posts: count })),
    },
  };
}

export function yearCharts({ year, perMonth }) {
  return {
    "stats-months": {
      type: "stacked-column",
      title: `Posts per month in ${year}`,
      data: perMonth.map((counts, index) => typesRow(MONTHS[index].slice(0, 3), counts)),
    },
  };
}

export function typeCharts({ label, perYear }) {
  return {
    "stats-years": {
      type: "stacked-column",
      title: `${label} per year`,
      data: perYear.map(({ year, count }) => ({ label: String(year), [label]: count })),
    },
  };
}
