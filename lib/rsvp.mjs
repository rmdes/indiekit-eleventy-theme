/**
 * An RSVP is a reply to an event with an answer in `rsvp`. The event's site
 * compares the value, so it is published exactly as https://indieweb.org/rsvp
 * lists it; the label is what people read.
 */
const LABELS = { yes: "Going", no: "Not going", maybe: "Might go", interested: "Interested" };

/**
 * @param {unknown} rsvp A post's `rsvp` front matter
 * @returns {{value: string, label: string}|undefined} Nothing for a plain reply or an unknown answer
 */
export function rsvpAnswer(rsvp) {
  const value = String(rsvp ?? "").toLowerCase().trim();
  return Object.hasOwn(LABELS, value) ? { value, label: LABELS[value] } : undefined;
}
