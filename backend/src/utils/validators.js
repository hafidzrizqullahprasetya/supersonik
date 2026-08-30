/**
 * Lightweight validators for request payloads.
 */

function isNonEmptyString(v) {
  return typeof v === "string" && v.trim().length > 0;
}

function isValidAudioType(v) {
  return v === "audio/mpeg" || v === "audio/wav";
}

function parseLyrics(input) {
  if (Array.isArray(input)) return input.map((s) => String(s).trim()).filter(Boolean);
  if (typeof input === "string")
    return input
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  return [];
}

function validateChantPayload(body) {
  const errors = [];
  if (!isNonEmptyString(body.title)) errors.push("title is required");
  if (body.audio_type && !isValidAudioType(body.audio_type))
    errors.push("audio_type must be audio/mpeg or audio/wav");
  if (body.sort_order !== undefined && !Number.isInteger(Number(body.sort_order)))
    errors.push("sort_order must be integer");
  return errors;
}

module.exports = { isNonEmptyString, isValidAudioType, parseLyrics, validateChantPayload };
