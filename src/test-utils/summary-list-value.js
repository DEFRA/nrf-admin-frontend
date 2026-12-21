import { getByText } from '@testing-library/dom'

/**
 * The value of a rendered summary list row: the `<dd>` beside the `<dt>`
 * that holds `keyText`.
 * @param {HTMLElement} container - the element holding the summary list
 * @param {string} keyText - the row's key, e.g. 'Boundary type'
 * @returns {HTMLElement} the row's value element
 */
export const summaryListValue = (container, keyText) =>
  /** @type {HTMLElement} */ (
    getByText(container, keyText, { selector: 'dt' }).nextElementSibling
  )
