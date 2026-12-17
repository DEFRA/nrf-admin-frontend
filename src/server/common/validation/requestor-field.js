import { maxFullNameLength, sanitizedText } from '@defra/nrf-library'

const TEXT_INPUT_HEADROOM = 4

/** A requester's name as typed into a form, before the form checks it */
export const requestorField = sanitizedText(
  maxFullNameLength * TEXT_INPUT_HEADROOM
)
  .allow('')
  .default('')
