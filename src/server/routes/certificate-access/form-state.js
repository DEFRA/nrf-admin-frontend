import {
  saveFlashFormState,
  takeFlashFormState
} from '#/server/common/helpers/flash-form-state.js'

const FLASH_PREFIX = 'certificateAccessForm'

/**
 * @typedef {{ values: Record<string, string>, errors: import('./form-validation.js').AddFormErrors }} FormState
 */

/** @param {{ request: import('@hapi/hapi').Request, state: FormState }} params */
export const saveFormState = ({ request, state }) =>
  saveFlashFormState({ prefix: FLASH_PREFIX, request, state })

/**
 * @param {import('@hapi/hapi').Request} request
 * @returns {FormState}
 */
export const takeFormState = (request) =>
  takeFlashFormState({
    prefix: FLASH_PREFIX,
    request,
    defaultValues: { email: '' }
  })
