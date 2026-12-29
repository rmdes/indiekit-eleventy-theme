import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

test("without the Last.fm plugin, what was saved before is shown", async () => {
  const file = path.join(mkdtempSync(path.join(tmpdir(), "lastfm-")), "archive.json");
  writeFileSync(file, JSON.stringify({ until: "2026-11-29T11:57:45.000Z", stats: { summary: {} }, scrobbles: [{ track: "A" }], loved: [] }));
  process.env.LASTFM_ARCHIVE = file;
  const { default: lastfmActivity } = await import("../_data/lastfmActivity.js");
  const data = await lastfmActivity();
  assert.equal(data.source, "archive");
  assert.equal(data.nowPlaying, null);
  assert.deepEqual(data.scrobbles, [{ track: "A" }]);
});
