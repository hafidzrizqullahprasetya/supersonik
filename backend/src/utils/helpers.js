/**
 * Shared helpers.
 */

function sanitizeFolder(input) {
  const raw = String(input || "misc");
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "");
  return cleaned || "misc";
}

module.exports = { sanitizeFolder };
