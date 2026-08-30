/**
 * Frontend shared helpers.
 * Kept as IIFE globals to preserve no-build single-file deploy,
 * but extracted for readability. Loaded before script.js if needed.
 */

/**
 * @param {string} source
 * @returns {string}
 */
function sourceFilename(source) {
  if (!source) return "";
  return source.split("/").pop();
}

/**
 * @param {number} time
 * @returns {string}
 */
function formatTime(time) {
  if (!Number.isFinite(time)) return "0:00";
  return `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, "0")}`;
}

// expose for legacy globals (optional – script.js has local copy but can reuse)
window.__civilionHelpers = { sourceFilename, formatTime };
