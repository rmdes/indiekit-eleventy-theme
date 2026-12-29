/**
 * webmentions/core.js — pure logic extracted from the client webmention widget.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  detectPlatform,
  formatDate,
} from "../js/webmentions/core.js";

// --- detectPlatform ---

test("detectPlatform maps the resolved platform field, folding unknown fedi → activitypub", () => {
  assert.equal(detectPlatform({ platform: "Mastodon" }), "mastodon");
  assert.equal(detectPlatform({ platform: "bluesky" }), "bluesky");
  assert.equal(detectPlatform({ platform: "webmention" }), "webmention");
  assert.equal(detectPlatform({ platform: "gotosocial" }), "activitypub");
});

test("detectPlatform falls back to URL heuristics when no platform field", () => {
  assert.equal(detectPlatform({ "wm-source": "https://brid.gy/repost/mastodon/x" }), "mastodon");
  assert.equal(detectPlatform({ "wm-source": "https://brid.gy/like/bluesky/x" }), "bluesky");
  assert.equal(detectPlatform({ "wm-source": "https://fed.brid.gy/y" }), "activitypub");
  assert.equal(detectPlatform({ author: { url: "https://bsky.app/profile/a" } }), "bluesky");
  assert.equal(detectPlatform({ "wm-source": "https://example.com" }), "webmention");
});

// --- formatDate ---

test("formatDate renders ISO as en-US short, empty for falsy", () => {
  assert.equal(formatDate("2026-03-02T00:00:00.000Z"), "Mar 2, 2026");
  assert.equal(formatDate(""), "");
  assert.equal(formatDate(null), "");
});
