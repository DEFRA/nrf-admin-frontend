import { maxInteger } from '@defra/nrf-library'

const WHOLE_NUMBER_PATTERN = /^\d+$/

/**
 * Checks a capacity typed into the form: a whole number of housing units, at
 * least 1 and within the range the impact assessor stores. Commas between
 * thousands are allowed.
 * @param {string} rawCapacity As submitted
 * @returns {{ value?: number, error?: string }}
 */
export function validateCapacity(rawCapacity) {
  const entered = rawCapacity.trim().replaceAll(',', '')
  if (!entered) {
    return { error: 'Enter the capacity' }
  }
  if (!WHOLE_NUMBER_PATTERN.test(entered)) {
    return { error: 'Capacity must be a whole number, like 15780' }
  }
  const capacity = Number(entered)
  if (capacity < 1 || capacity > maxInteger) {
    return {
      error: `Capacity must be between 1 and ${maxInteger.toLocaleString('en-GB')}`
    }
  }
  return { value: capacity }
}
