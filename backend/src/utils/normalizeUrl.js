/**
 * Shared URL normalizer: Supabase storage URL -> local /media/ path.
 * Used by migrate seed and API layers.
 * @param {string} url
 * @returns {string}
 */
function normalizeUrl(url) {
  if (!url) return url;
  const marker = "/storage/v1/object/public/media/";
  if (url.includes(marker)) {
    const subpath = url.split(marker)[1];
    return `/media/${subpath}`;
  }
  return url;
}

module.exports = { normalizeUrl };
