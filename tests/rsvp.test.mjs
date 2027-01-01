import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import nunjucks from "nunjucks";
import { rsvpAnswer } from "../lib/rsvp.mjs";

test("the four answers keep their value and get a label", () => {
  assert.deepEqual(["yes", "no", "maybe", "interested"].map((v) => rsvpAnswer(v)?.label), ["Going", "Not going", "Might go", "Interested"]);
  assert.deepEqual(rsvpAnswer(" Yes "), { value: "yes", label: "Going" });
});

test("anything else is not an answer", () => {
  for (const value of [undefined, null, "", "perhaps", "constructor"]) assert.equal(rsvpAnswer(value), undefined);
});

// The real component, without the card it fetches for the address.
const source = readFileSync(new URL("../_includes/components/reply-context.njk", import.meta.url), "utf8").replace(/{% unfurl .*? %}/g, "");
const env = new nunjucks.Environment(null, { autoescape: true });
env.addFilter("rsvpAnswer", rsvpAnswer);
const render = (data) => env.renderString(source, data);

test("the answer belongs to the post, not to the event it links to", () => {
  const html = render({ inReplyTo: "https://events.example/1", rsvp: "yes" });
  const answer = html.indexOf('<data class="p-rsvp" value="yes">Going</data>');
  assert.ok(answer > 0, html);
  assert.ok(answer < html.indexOf("u-in-reply-to h-cite"), "p-rsvp is inside the h-cite of the event");
  assert.ok(!html.includes("In reply to"));
});

test("a plain reply is unchanged", () => {
  const html = render({ inReplyTo: "https://site.example/1" });
  assert.ok(html.includes("In reply to:") && !html.includes("p-rsvp"));
});
