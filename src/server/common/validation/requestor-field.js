import { sanitizedText } from '@defra/nrf-library'

import { MAX_REQUESTOR_LENGTH } from '../helpers/validate-requestor.js'

const TEXT_INPUT_HEADROOM = 4

/** A requester's name as typed into a form, before the form checks it */
export const requestorField = sanitizedText(
  MAX_REQUESTOR_LENGTH * TEXT_INPUT_HEADROOM
)
  .allow('')
  .default('')
