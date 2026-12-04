/**
 * Maps govukSummaryList rows to their key and value text (or html, for a
 * value given as html), so a test can compare a set of rows in one assertion.
 * @param {import('#/server/common/types/summary-list.js').SummaryListRow[]} rows
 * @returns {Record<string, string>}
 */
export const summaryListRowText = (rows) =>
  Object.fromEntries(
    rows.map((row) => [row.key.text, row.value.text ?? row.value.html])
  )
