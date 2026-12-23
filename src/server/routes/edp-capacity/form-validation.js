import { formatNumber, maxInteger } from '@defra/nrf-library'

const WHOLE_NUMBER_PATTERN = /^\d+$/
const THOUSANDS_SEPARATED_PATTERN = /^\d{1,3}(,\d{3})+$/

/**
 * Checks a capacity typed into the form: a whole number of housing units, at
 * least 1 and within the range the impact assessor stores. Commas are allowed
 * only between groups of three digits, like 1,000,000.
 * @param {string} rawCapacity As submitted
 * @returns {{ value?: number, error?: string }}
 */
export function validateCapacity(rawCapacity) {
  const trimmed = rawCapacity.trim()
  if (!trimmed) {
    return { error: 'Enter the capacity' }
  }
  const entered = THOUSANDS_SEPARATED_PATTERN.test(trimmed)
    ? trimmed.replaceAll(',', '')
    : trimmed
  if (!WHOLE_NUMBER_PATTERN.test(entered)) {
    return { error: 'Capacity must be a whole number, like 15780' }
  }
  const capacity = Number(entered)
  if (capacity < 1 || capacity > maxInteger) {
    return {
      error: `Capacity must be between 1 and ${formatNumber(maxInteger)}`
    }
  }
  return { value: capacity }
}
