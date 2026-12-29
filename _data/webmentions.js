import { cachedFetch } from "../lib/data-fetch.js";
import { dataLog } from "../lib/log.js";
import { responsesApi } from "../lib/responses.js";
import loadedPlugins from "./loadedPlugins.js";

const INDIEKIT_URL = process.env.INDIEKIT_URL || process.env.SITE_URL || "";

export default async function () {
  if (!INDIEKIT_URL) {
    dataLog("[webmentions] SITE_URL/INDIEKIT_URL unset — skipping");
    return [];
  }
  try {
    // Short, so that a build shows what was hidden or blocked just before it
    const data = await cachedFetch(
      `${INDIEKIT_URL}${responsesApi(loadedPlugins())}?per-page=10000`,
      { duration: "1m", type: "json" }
    );
    return data.children || [];
  } catch (e) {
    dataLog(`[webmentions] API unavailable: ${e.message}`);
    return [];
  }
}
