/**
 * Small copies of the covers of the podcasts in the podroll, by feed URL
 */
import { resolve } from "node:path";

import Image from "@11ty/eleventy-img";

import { cachedFetch, FETCH_TIMEOUT_MS } from "../lib/data-fetch.js";
import { dataLog } from "../lib/log.js";
import { podcastCovers } from "../lib/podcast-covers.mjs";

const INDIEKIT_URL = process.env.SITE_URL || "https://example.com";

export default async function ({ eleventy }) {
  const outputDir =
    process.env.IMG_PUBLIC_DIR ||
    resolve(eleventy?.directories?.output || "_site", "img");

  try {
    const { items } = await cachedFetch(
      `${INDIEKIT_URL}/podrollapi/api/sources`,
      { duration: "15m", type: "json" },
    );
    return await podcastCovers(items, async (src) => {
      const { webp } = await Image(src, {
        widths: [128],
        formats: ["webp"],
        outputDir,
        urlPath: "/img/",
        cacheOptions: {
          duration: "30d",
          fetchOptions: { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) },
        },
      });
      return webp[0].url;
    });
  } catch (error) {
    dataLog(`[podcastCovers] API unavailable: ${error.message}`);
    return {};
  }
}
