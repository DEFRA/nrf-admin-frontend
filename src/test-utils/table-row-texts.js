import { getAllByRole } from '@testing-library/dom'

/**
 * The text of each table row on the page, header row included, with
 * whitespace collapsed.
 *
 * @param {Document} document
 * @returns {string[]}
 */
export const tableRowTexts = (document) =>
  getAllByRole(document, 'row').map((row) =>
    row.textContent.replace(/\s+/g, ' ').trim()
  )
