import { MONTHS, yearCharts } from "./lib/stats-charts.mjs";

export default {
  layout: "layouts/base.njk",
  pagination: { data: "collections.statsYears", size: 1, alias: "stats" },
  permalink: "/stats/{{ stats.year }}/",
  monthNames: MONTHS,
  eleventyComputed: {
    title: (data) => `Stats for ${data.stats?.year ?? ""}`,
    charts: (data) => (data.stats?.total ? yearCharts(data.stats) : {}),
  },
};
