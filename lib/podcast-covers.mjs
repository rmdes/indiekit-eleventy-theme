/**
 * Small copies of podcast covers.
 *
 * Covers come as large as 3000×3000: loading them as they are for a list of 64
 * podcasts is 36 MB. One 128px copy each is made at build time instead, in the
 * image directory that builds share, so a cover is only made once.
 *
 * @param {Array<{ xmlUrl?: string, image?: string }>} podcasts
 * @param {(src: string) => Promise<string>} makeCopy - returns the copy's URL
 * @returns {Promise<Record<string, string>>} Copy URL by feed URL. A cover that
 *   can't be fetched or read is left out; the page shows the podcast's initial.
 */
export async function podcastCovers(podcasts, makeCopy) {
  const covers = {};
  // One at a time: decoding many of these at once needs a lot of memory
  for (const { xmlUrl, image } of podcasts) {
    if (!xmlUrl || !image) continue;
    try {
      covers[xmlUrl] = await makeCopy(image);
    } catch (error) {
      console.warn(`[podcastCovers] ${image}: ${error.message}`);
    }
  }
  return covers;
}
