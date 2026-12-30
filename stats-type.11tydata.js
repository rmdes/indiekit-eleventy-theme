import { typeCharts } from "./lib/stats-charts.mjs";

export default {
  layout: "layouts/base.njk",
  pagination: { data: "collections.statsTypes", size: 1, alias: "stats" },
  permalink: "/stats/{{ stats.key }}/",
  eleventyComputed: {
    title: (data) => `${data.stats?.label ?? ""} stats`,
    charts: (data) => (data.stats?.total ? typeCharts(data.stats) : {}),
  },
};
