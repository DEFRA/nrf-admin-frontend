/**
 * Lets a formatted date and time wrap only between the two, so it takes at
 * most two lines in a narrow table column.
 *
 * @param {string} dateTimeText - as formatDateTime returns it, e.g. '23 Mar 2026 at 14:30'
 * @returns {string} the same text, with every space but the one before 'at' non-breaking
 */
export const wrapBeforeTime = (dateTimeText) =>
  dateTimeText.replaceAll(/ (?!at )/g, '\u00a0')
