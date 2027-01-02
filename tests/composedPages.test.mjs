import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { filterComposedPages, RESERVED_ROOT_SLUGS } from "../lib/composed-pages.mjs";

/** Build a well-formed published v4 page entry, with optional overrides. */
const validPage = (slug, over = {}) => ({
  schemaVersion: 4,
  kind: "page",
  target: { route: `/${slug}/`, title: slug },
  tree: { id: "root", children: [] },
  updatedAt: "2026-06-19T00:00:00.000Z",
  ...over,
});

test("keeps a well-formed v4 page entry", () => {
  const out = filterComposedPages([validPage("about")]);
  assert.equal(out.length, 1);
  assert.equal(out[0].target.route, "/about/");
});

test("drops entries failing the v4/page/route/tree gate", () => {
  const bad = [
    validPage("a", { schemaVersion: 3 }), // wrong schemaVersion
    validPage("b", { kind: "homepage" }), // wrong kind
    validPage("c", { target: { route: "/a/b/" } }), // multi-segment route
    validPage("d", { target: { route: "about" } }), // not slash-wrapped
    validPage("e", { target: { route: "/Mixed/" } }), // uppercase slug
    validPage("f", { tree: undefined }), // missing tree
    validPage("g", { target: undefined }), // missing target
  ];
  assert.deepEqual(filterComposedPages(bad), []);
});

test("drops a composed page colliding with an authored content/pages/<slug>.md", () => {
  const authored = new Set(["about"]);
  const out = filterComposedPages([validPage("about"), validPage("uses")], authored);
  assert.equal(out.length, 1);
  assert.equal(out[0].target.route, "/uses/");
});

test("returns [] for a non-array artifact", () => {
  assert.deepEqual(filterComposedPages(null), []);
  assert.deepEqual(filterComposedPages({}), []);
  assert.deepEqual(filterComposedPages(undefined), []);
});

test("defaults authoredSlugs to empty set (no collision filtering)", () => {
  const out = filterComposedPages([validPage("about"), validPage("uses")]);
  assert.equal(out.length, 2);
});

test("filters a mixed batch to only the surviving entries, preserving order", () => {
  const batch = [
    validPage("first"),
    validPage("bad", { schemaVersion: 2 }),
    validPage("collide"),
    validPage("last"),
  ];
  const out = filterComposedPages(batch, new Set(["collide"]));
  assert.deepEqual(
    out.map((e) => e.target.route),
    ["/first/", "/last/"],
  );
});

// Phase 7 Task 6 — reserved root-template slug guard.

test("every address the theme builds is reserved", () => {
  const root = new URL("../", import.meta.url);
  const own = new Set();
  for (const file of readdirSync(root).filter((name) => name.endsWith(".njk"))) {
    const source = readFileSync(new URL(file, root), "utf8");
    const permalink = source.match(/^\s*permalink:\s*["'`]?\/?([a-z0-9-]+)\//m);
    if (permalink) own.add(permalink[1]);
  }
  for (const file of readdirSync(root).filter((name) => /^stats.*\.js$/.test(name))) own.add("stats");
  assert.ok(own.size > 20, `found only ${own.size}`);
  for (const slug of own) assert.ok(RESERVED_ROOT_SLUGS.has(slug), slug);
});

test("a composed page at a reserved address is dropped; /cv/ and /about/ are free", () => {
  const out = filterComposedPages(
    [validPage("stats"), validPage("cv"), validPage("about")],
    RESERVED_ROOT_SLUGS,
  );
  assert.deepEqual(out.map((e) => e.target.route), ["/cv/", "/about/"]);
});
