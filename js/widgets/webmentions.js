/**
 * Recent webmentions widget — Alpine component.
 * Extracted from the widget partial (site-builder Phase 3): inline factory
 * scripts inside <is-land> raced Alpine hydration (factory undefined), and
 * per-block renderFile would duplicate the script per instance. Alpine.data()
 * in alpine:init is the theme's established pattern (see js/comments.js).
 */
document.addEventListener("alpine:init", () => {
  Alpine.data("webmentionsWidget", () => ({
    tab: 'inbound',
    loading: false,
    error: null,
    mentions: [],
    async init() {
      this.loading = true;
      try {
        const response = await fetch(`${this.$root.dataset.api}?per-page=50`);
        const { children = [] } = response.ok ? await response.json() : {};

        this.mentions = children.sort((a, b) => {
          return new Date(b.published || b['wm-received'] || 0) - new Date(a.published || a['wm-received'] || 0);
        });
      } catch (e) {
        this.error = 'Could not load';
      } finally {
        this.loading = false;
      }
    },
    formatPath(url) {
      try { return new URL(url).pathname; } catch { return url; }
    }
  }));
});
