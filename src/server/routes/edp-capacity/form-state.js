import {
  saveFlashFormState,
  takeFlashFormState
} from '#/server/common/helpers/flash-form-state.js'

const FLASH_PREFIX = 'edpCapacityForm'

/**
 * @typedef {{ values: Record<string, string>, errors: { capacity?: string } }} FormState
 */

/** @param {{ request: import('@hapi/hapi').Request, state: FormState }} params */
export const saveFormState = ({ request, state }) =>
  saveFlashFormState({ prefix: FLASH_PREFIX, request, state })

/**
 * @param {{ request: import('@hapi/hapi').Request, capacity: number }} params
 * @returns {FormState} The rejected submission, else the EDP's capacity
 */
export const takeFormState = ({ request, capacity }) =>
  takeFlashFormState({
    prefix: FLASH_PREFIX,
    request,
    defaultValues: { capacity: String(capacity) }
  })
