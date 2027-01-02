/**
 * Post type of a post, by the names Site-Config uses, and a selection by type.
 * @module lib/post-type
 */

/** @param {object} post @returns {string} */
export function postType(post) {
  const d = post.data ?? {};
  if (d.inReplyTo || d.in_reply_to) return "reply";
  if (d.likeOf || d.like_of) return "like";
  if (d.bookmarkOf || d.bookmark_of) return "bookmark";
  if (d.repostOf || d.repost_of) return "repost";
  if (d.photo && d.photo.length) return "photo";
  return d.title ? "article" : "note";
}

// The names are typed by hand in Site-Config: accept "Notes" and "replies" too
const names = (value) =>
  (Array.isArray(value) ? value : []).map((name) =>
    String(name).trim().toLowerCase().replace(/ies$/, "y").replace(/s$/, ""),
  ).filter(Boolean);

/**
 * Posts of the types to include, minus the types to exclude. An empty list of
 * types to include means all of them.
 * @param {object[]} posts
 * @param {string[]} [include]
 * @param {string[]} [exclude]
 * @returns {object[]}
 */
export function selectPostTypes(posts, include, exclude) {
  if (!Array.isArray(posts)) return [];
  const wanted = names(include);
  const unwanted = names(exclude);
  return posts.filter((post) => {
    const type = postType(post);
    return (wanted.length === 0 || wanted.includes(type)) && !unwanted.includes(type);
  });
}
