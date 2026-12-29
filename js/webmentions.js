/**
 * Client-side webmention widget — entry/orchestration module.
 *
 * Supplements build-time cached webmentions with real-time data from the
 * address the page names (data-api, see lib/responses.js). Split into modules:
 *   webmentions/core.js   — pure logic + cache (unit-tested)
 *   webmentions/render.js — DOM rendering
 *   webmentions/reply.js  — owner-only reply form + Micropub submit
 *
 * Loaded as <script type="module"> from base.njk.
 */
import { createCache, detectPlatform } from "./webmentions/core.js";
import { processWebmentions, createProvenanceBadge } from "./webmentions/render.js";
import { wireReplyButtons } from "./webmentions/reply.js";

const container = document.querySelector('[data-webmentions]');
if (container) {
  const target = container.dataset.target;
  const domain = container.dataset.domain;
  if (target && domain) {
    initWebmentions(target, container.dataset.api);
  }
}

function initWebmentions(target, api) {
  // Fetch both with and without trailing slash since webmention.io stores
  // targets inconsistently (Bridgy sends different formats).
  const targetWithSlash = target.endsWith('/') ? target : target + '/';
  const targetWithoutSlash = target.endsWith('/') ? target.slice(0, -1) : target;
  const urls = [targetWithSlash, targetWithoutSlash].map(
    (url) => `${api}?target=${encodeURIComponent(url)}&per-page=1000`
  );

  const hasBuildTimeSection = document.getElementById('webmentions') !== null;

  // Cache API responses in sessionStorage (5 min TTL) so webmentions persist
  // across page refreshes without re-fetching every time.
  const cache = createCache(`wm-data-${target}`, 5 * 60 * 1000);

  // Try cached data first (renders instantly on refresh)
  const cached = cache.get();
  if (cached) {
    processWebmentions(cached, hasBuildTimeSection);
  }

  // Always fetch fresh data (updates cache for next refresh)
  Promise.all(
    urls.map((url) => fetch(url).then((res) => res.ok ? res.json() : { children: [] }).catch(() => ({ children: [] })))
  )
    .then((feeds) => {
      // Some answer both forms of the address with the same items
      const children = [...new Map(feeds.flatMap((feed) => feed.children || []).map((wm) => [wm['wm-id'], wm])).values()];

      cache.set(children);

      // Only render if we didn't already render from cache
      if (!cached) {
        processWebmentions(children, hasBuildTimeSection);
      }
    })
    .catch((err) => {
      console.debug('[Webmentions] Error fetching:', err.message);
    });

  // Populate provenance badges on build-time reply cards
  document.querySelectorAll('.webmention-replies li[data-wm-url]').forEach(function (li) {
    var source = li.dataset.wmSource || '';
    var authorUrl = li.dataset.authorUrl || '';
    var platform = detectPlatform({ platform: li.dataset.platform, 'wm-source': source, author: { url: authorUrl } });
    li.dataset.platform = platform;

    var badgeSlot = li.querySelector('.wm-provenance-badge');
    if (badgeSlot) {
      badgeSlot.replaceWith(createProvenanceBadge(platform));
    }

    // Set platform on reply button
    var replyBtn = li.querySelector('.wm-reply-btn');
    if (replyBtn) {
      replyBtn.dataset.platform = platform;
    }
  });

  // Show reply buttons when owner is detected (event from comments.js)
  document.addEventListener('owner:detected', function () {
    wireReplyButtons();
  });
}
