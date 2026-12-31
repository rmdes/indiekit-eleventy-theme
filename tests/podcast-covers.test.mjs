import { test } from "node:test";
import assert from "node:assert/strict";

import { podcastCovers } from "../lib/podcast-covers.mjs";

test("podcastCovers maps feeds to copies, and leaves out what it can't read", async (t) => {
  t.mock.method(console, "warn", () => {});
  const covers = await podcastCovers(
    [
      { xmlUrl: "https://a.example/feed", image: "https://a.example/a.jpg" },
      { xmlUrl: "https://b.example/feed", image: "https://b.example/broken" },
      { xmlUrl: "https://c.example/feed" },
      { xmlUrl: "https://d.example/feed", image: "https://d.example/d.jpg" },
    ],
    async (src) => {
      if (src.endsWith("broken")) throw new Error("400");
      return `/img/${src.at(-5)}.webp`;
    },
  );
  assert.deepEqual(covers, {
    "https://a.example/feed": "/img/a.webp",
    "https://d.example/feed": "/img/d.webp",
  });
});
