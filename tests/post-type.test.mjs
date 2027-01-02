import { test } from "node:test";
import assert from "node:assert/strict";
import { selectPostTypes } from "../lib/post-type.mjs";
import { topCategories } from "../lib/categories.mjs";

const posts = [
  { data: {} },
  { data: { title: "T" } },
  { data: { title: "T", bookmarkOf: "https://a.example" } },
  { data: { like_of: "https://a.example" } },
  { data: { inReplyTo: "https://a.example" } },
  { data: { photo: [{ url: "/a.jpg" }] } },
];
const at = (include, exclude) => selectPostTypes(posts, include, exclude).map((post) => posts.indexOf(post));

test("without a choice every post is kept", () => {
  for (const none of [undefined, null, [], [""]]) assert.equal(at(none, none).length, posts.length);
});

test("types to include and to exclude are both obeyed", () => {
  assert.deepEqual(at(["note", "article"]), [0, 1]);
  assert.deepEqual(at([], ["reply"]), [0, 1, 2, 3, 5]);
  assert.deepEqual(at(["note", "reply"], ["reply"]), [0]);
});

test("names typed in another form are understood", () => {
  assert.deepEqual(at([" Notes", "replies", "Bookmarks"]), [0, 2, 4]);
});

test("the most used categories, in their own order", () => {
  const all = [{ name: "a", count: 1 }, { name: "b", count: 9 }, { name: "c", count: 5 }];
  assert.deepEqual(topCategories(all, 2).map((c) => c.name), ["b", "c"]);
  assert.deepEqual(topCategories(undefined, 2), []);
});
