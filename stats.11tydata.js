import { overviewCharts } from "./lib/stats-charts.mjs";

// Paginated over a list of one, or of none on a site with too few posts: then no page is built
export default {
  layout: "layouts/base.njk",
  title: "Stats",
  pagination: { data: "collections.statsOverview", size: 1, alias: "stats" },
  permalink: "/stats/",
  eleventyComputed: {
    charts: (data) => (data.stats?.total ? overviewCharts(data.stats) : {}),
  },
};
