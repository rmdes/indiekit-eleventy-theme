import { test } from "node:test";
import assert from "node:assert/strict";

import { responsesApi, responsesTo } from "../lib/responses.js";

test("a site has one source: the conversations plugin when loaded, webmention-io when not", () => {
  assert.equal(responsesApi({ conversations: true, "webmention-io": true }), "/conversations/api/responses");
  assert.equal(responsesApi({ "webmention-io": true }), "/webmentions/api/mentions");
});

test("responses to any address of a post are found, whatever its ending", () => {
  const to = (target, extra) => ({ "wm-target": target, ...extra });
  const items = [
    to("https://site.example/notes/1"), to("https://site.example/notes/1/"), to("https://site.example/notes/1/#part"),
    to("https://site.example/old/1.html"), to("https://site.example/notes/12"), {},
  ];
  assert.deepEqual(responsesTo(items, ["https://site.example/notes/1/", "https://site.example/old/1.html"]), items.slice(0, 4));
  assert.deepEqual(responsesTo(undefined, ["https://site.example/notes/1/"]), []);
});

test("several replies by one person are all kept; the owner's answers are left to the browser", () => {
  const reply = (url, extra) => ({ "wm-target": "https://site.example/1", "wm-property": "in-reply-to", author: { url: "https://jane.example" }, url, ...extra });
  const items = [reply("https://jane.example/a"), reply("https://jane.example/b"), reply("https://site.example/r", { is_owner: true, parent_url: "https://jane.example/a" })];
  assert.deepEqual(responsesTo(items, ["https://site.example/1"]), items.slice(0, 2));
});
