/**
 * Links in a note that get a preview card: a short paragraph of the author
 * that ends with one link to another site.
 * @module lib/note-links
 */

const LINK_PARAGRAPH = /<p>([^<]{0,80})?<a\s+href="(https?:\/\/[^"]+)"[^>]*>[^<]*<\/a>\s*<\/p>/g;

// Comments and webmentions are other people's words. A card there would show a
// stranger's link as a large picture on this site, and make every build fetch it.
const RESPONSES = /<section\b[^>]*\bid="(?:comments|webmentions)"/;

/**
 * @param {string} html - Full page
 * @param {string} siteHost - This site's host name
 * @returns {Array<{url: string, end: number}>} Links, and where their paragraph ends
 */
export function findNoteLinks(html, siteHost) {
  const responses = html.search(RESPONSES);
  const own = responses === -1 ? html : html.slice(0, responses);
  const links = [];
  for (const match of own.matchAll(LINK_PARAGRAPH)) {
    try {
      const host = new URL(match[2]).hostname;
      if (host === siteHost || host.endsWith(`.${siteHost}`)) continue;
      links.push({ url: match[2], end: match.index + match[0].length });
    } catch {
      // Not an address
    }
  }
  return links;
}
