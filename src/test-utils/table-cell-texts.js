import { getAllByRole } from '@testing-library/dom'

/**
 * The text of each column heading in the table, trimmed.
 *
 * @param {HTMLElement} table
 * @returns {string[]}
 */
export const columnHeadingTexts = (table) =>
  getAllByRole(table, 'columnheader').map((heading) =>
    heading.textContent.trim()
  )

/**
 * The first body row's cell text, trimmed, keyed by column heading.
 *
 * @param {HTMLElement} table
 * @returns {Record<string, string>}
 */
export const firstRowCellTexts = (table) => {
  const cells = getAllByRole(getAllByRole(table, 'row')[1], 'cell')
  return Object.fromEntries(
    columnHeadingTexts(table).map((heading, index) => [
      heading,
      cells[index].textContent.trim()
    ])
  )
}
