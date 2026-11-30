import { planningTypeOptions } from '@defra/nrf-library'

/**
 * The display text of a saved planning type, as the user chose it. A value
 * the service no longer offers is shown as saved rather than hidden.
 * @param {string} [value] - the planning type the backend stores
 * @returns {string | undefined}
 */
export const planningTypeText = (value) =>
  planningTypeOptions.find((option) => option.value === value)?.text ?? value
