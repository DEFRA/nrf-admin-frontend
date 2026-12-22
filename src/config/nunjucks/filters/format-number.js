// Enough to show any amount the backend stores without rounding it
const MAXIMUM_FRACTION_DIGITS = 20

const formatter = new Intl.NumberFormat('en-GB', {
  maximumFractionDigits: MAXIMUM_FRACTION_DIGITS
})

/**
 * A number with thousands separators and all its decimal places, such as an
 * impact total in kg per year.
 * @param {number} value
 * @returns {string}
 */
export const formatNumber = (value) => formatter.format(value)
