/**
 * Responses to this site's posts: replies, likes, reposts, bookmarks, mentions.
 *
 * They come from ONE address per site and are never merged here. The
 * conversations plugin merges its own items with those of webmention-io, removes
 * duplicates and applies moderation. A site without it has webmentions only.
 */
export const responsesApi = (plugins = {}) =>
  plugins.conversations ? "/conversations/api/responses" : "/webmentions/api/mentions";

/**
 * Responses to one post, at its address or one it had before
 * @param {Array} responses - JF2 entries
 * @param {Array<string>} urls - Absolute addresses of the post
 * @returns {Array} JF2 entries, without the owner's answers to them: the
 *   browser puts those under what they answer (js/webmentions/render.js)
 */
export function responsesTo(responses, urls) {
  const trim = (url) => (url ?? "").replace(/#.*$/, "").replace(/\/$/, "");
  const targets = new Set(urls.map((url) => trim(url)));
  return (responses ?? []).filter(
    (item) => targets.has(trim(item["wm-target"])) && !(item.is_owner && item.parent_url),
  );
}
