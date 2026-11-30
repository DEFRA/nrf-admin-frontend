/**
 * Maps govukSummaryList rows to their key and value text, so a test can
 * compare a set of rows in one assertion.
 * @param {Array<{ key: { text: string }, value: { text: string } }>} rows
 * @returns {Record<string, string>}
 */
export const summaryListRowText = (rows) =>
  Object.fromEntries(rows.map((row) => [row.key.text, row.value.text]))
