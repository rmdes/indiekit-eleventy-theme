/**
 * Guards for JavaScript that lives inside templates, where neither the
 * Eleventy build nor a linter notices a break.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import nunjucks from "nunjucks";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

// --- Share widget: the post title is passed to an Alpine expression ---

function shareTextFor(title) {
  const env = new nunjucks.Environment(
    { getSource: (name) => ({ src: name === "share" ? read("_includes/components/widgets/share.njk") : "", path: name }) },
    { autoescape: true },
  );
  env.addFilter("jsonEncode", (value) => JSON.stringify(value));
  const html = env.render("share", { title, site: { url: "https://example.com" }, page: { url: "/p/" } });
  // What the browser hands to Alpine: the attribute with entities decoded
  const expression = html
    .match(/x-data="(fediverseInteract[^"]*)"/)[1]
    .replaceAll("&#39;", "'").replaceAll("&quot;", '"').replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">").replaceAll("&#92;", "\\").replaceAll("&amp;", "&");
  return vm.runInNewContext(expression, { fediverseInteract: (text) => text });
}

for (const title of ["Plain", "We're living", 'She said "no"', "Back\\slash", "L'été <b> & co"]) {
  test(`share widget passes the title through intact: ${title}`, () => {
    assert.equal(shareTextFor(title), `${title} https://example.com/p/`);
  });
}

test("share widget on an untitled post shares just the URL", () => {
  assert.equal(shareTextFor(undefined), "https://example.com/p/");
});

// --- Theme: Tailwind's dark: styles need .dark, theme.css also follows the OS ---

function initTheme({ saved = null, osDark, mode = "auto" }) {
  const script = read("_includes/layouts/base.njk").match(/<script>\s*\/\/ Apply theme immediately[\s\S]*?<\/script>/)[0]
    .replace(/<\/?script>/g, "")
    .replace(/\{\{[^}]*branding\.mode[^}]*\}\}/, mode); // filled in by the build
  const classes = new Set();
  const classList = {
    add: (c) => classes.add(c),
    remove: (c) => classes.delete(c),
    toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)),
  };
  const media = { matches: osDark, addEventListener: (_, fn) => { media.onchange = fn; } };
  const matchMedia = () => media;
  vm.runInNewContext(script, {
    document: { documentElement: { classList } },
    localStorage: { getItem: () => saved },
    matchMedia,
    window: { matchMedia },
  });
  return { classes: () => [...classes], setOs(dark) { media.matches = dark; media.onchange?.(media); } };
}

test("a dark OS with no saved choice gets .dark", () => {
  assert.deepEqual(initTheme({ osDark: true }).classes(), ["dark"]);
});

test("a light OS with no saved choice gets no class", () => {
  assert.deepEqual(initTheme({ osDark: false }).classes(), []);
});

test("a saved choice wins over the OS", () => {
  assert.deepEqual(initTheme({ saved: "light", osDark: true }).classes(), ["light"]);
  assert.deepEqual(initTheme({ saved: "dark", osDark: false }).classes(), ["dark"]);
});

test("without a saved choice the page follows a live OS change", () => {
  const page = initTheme({ osDark: true });
  page.setOs(false);
  assert.deepEqual(page.classes(), []);
});

test("with a saved choice a live OS change is ignored", () => {
  const page = initTheme({ saved: "dark", osDark: true });
  page.setOs(false);
  assert.deepEqual(page.classes(), ["dark"]);
});

test("Site-Config's light or dark setting wins over the OS, and a saved choice over both", () => {
  assert.deepEqual(initTheme({ mode: "light", osDark: true }).classes(), []);
  assert.deepEqual(initTheme({ mode: "dark", osDark: false }).classes(), ["dark"]);
  assert.deepEqual(initTheme({ mode: "light", osDark: false, saved: "dark" }).classes(), ["dark"]);
  assert.deepEqual(initTheme({ mode: "dark", osDark: true, saved: "light" }).classes(), ["light"]);
});

test("a site set to light stays light when the OS changes", () => {
  const page = initTheme({ mode: "light", osDark: false });
  page.setOs(true);
  assert.deepEqual(page.classes(), []);
});
