/**
 * webmentions/core.js — pure logic + cache, extracted from js/webmentions.js.
 *
 * No DOM access here (except the sessionStorage cache, which degrades safely).
 * These functions are unit-tested in tests/webmentions-core.test.mjs.
 */

/** Resolve a mention's display platform (given by the conversations plugin, else URL heuristics). */
export function detectPlatform(item) {
  if (item.platform) {
    const p = item.platform.toLowerCase();
    if (p === 'mastodon') return 'mastodon';
    if (p === 'bluesky') return 'bluesky';
    if (p === 'webmention') return 'webmention';
    // All other fediverse software (pleroma, misskey, gotosocial, fedify, etc.)
    return 'activitypub';
  }

  // Fallback: URL heuristics for webmention.io data and build-time cards
  const source = item['wm-source'] || '';
  const authorUrl = (item.author && item.author.url) || '';
  if (source.includes('brid.gy/') && source.includes('/mastodon/')) return 'mastodon';
  if (source.includes('brid.gy/') && source.includes('/bluesky/')) return 'bluesky';
  if (source.includes('fed.brid.gy')) return 'activitypub';
  if (authorUrl.includes('bsky.app')) return 'bluesky';
  return 'webmention';
}

/** Format an ISO date string as "Mon D, YYYY" (en-US). Empty string for falsy input. */
export function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * sessionStorage-backed cache with a TTL. Degrades to a no-op when storage is
 * unavailable. Kept here so the entry module stays declarative.
 */
export function createCache(cacheKey, ttlMs) {
  return {
    get() {
      try {
        const cached = sessionStorage.getItem(cacheKey);
        if (!cached) return null;
        const parsed = JSON.parse(cached);
        if (Date.now() - parsed.ts > ttlMs) {
          sessionStorage.removeItem(cacheKey);
          return null;
        }
        return parsed.children;
      } catch {
        return null;
      }
    },
    set(children) {
      try {
        sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), children }));
      } catch {
        // sessionStorage full or unavailable - no problem
      }
    },
  };
}
