/**
 * Normalizes a date string or Date object to UTC midnight (YYYY-MM-DDT00:00:00.000Z)
 * so daily attendance uniqueness works consistently regardless of time-of-day.
 * @param {string|Date} input
 * @returns {Date}
 */
function normalizeUtcDate(input) {
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error('Invalid date format');
  }
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
}

module.exports = { normalizeUtcDate };
