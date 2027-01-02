import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findNoteLinks } from "../lib/note-links.mjs";

const link = (url) => `<p>See <a href="${url}">this</a></p>`;
const urls = (html) => findNoteLinks(html, "me.example").map((found) => found.url);

test("the author's links to other sites are found, with the place for the card", () => {
  const html = `<article>${link("https://a.example/x")}rest</article>`;
  const [found] = findNoteLinks(html, "me.example");
  assert.equal(found.url, "https://a.example/x");
  assert.ok(html.slice(found.end).startsWith("rest"));
});

test("links to the site itself are not", () => {
  assert.deepEqual(urls(link("https://me.example/a") + link("https://www.me.example/b")), []);
});

test("links in comments and webmentions are not", () => {
  const spam = link("https://spam.example/");
  for (const id of ["comments", "webmentions"]) {
    assert.deepEqual(urls(`${link("https://a.example/")}<section class="x" id="${id}">${spam}</section>`), ["https://a.example/"]);
  }
});

test("the templates still carry the ids this depends on", () => {
  for (const id of ["comments", "webmentions"]) {
    const template = readFileSync(new URL(`../_includes/components/${id}.njk`, import.meta.url), "utf8");
    assert.match(template, new RegExp(`<section\\b[^>]*\\bid="${id}"`));
  }
});
