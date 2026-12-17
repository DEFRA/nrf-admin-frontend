import { statusCodes } from '#/server/common/constants/status-codes.js'
import {
  saveFlashFormState,
  takeFlashFormState
} from '#/server/common/helpers/flash-form-state.js'

const FLASH_PREFIX = 'privateBetaUsersForm'

/**
 * @typedef {import('#/server/common/helpers/flash-form-state.js').FlashFormState<
 *   import('./form-validation.js').AddFormErrors | import('./form-validation.js').RemoveFormErrors
 * >} FormState
 */

/** @returns {Record<string, string>} A blank add form */
export const emptyAddFormValues = () => ({
  email: '',
  requestor: '',
  jiraTicket: ''
})

/** @returns {Record<string, string>} A blank remove form */
export const emptyRemoveFormValues = () => ({ requestor: '', jiraTicket: '' })

/** @param {{ request: import('@hapi/hapi').Request, state: FormState }} params */
export const saveFormState = ({ request, state }) =>
  saveFlashFormState({ prefix: FLASH_PREFIX, request, state })

/**
 * @param {{ request: import('@hapi/hapi').Request, defaultValues: Record<string, string> }} params defaultValues is used when no submission was rejected
 * @returns {FormState}
 */
export const takeFormState = ({ request, defaultValues }) =>
  takeFlashFormState({ prefix: FLASH_PREFIX, request, defaultValues })

/** @param {FormState['errors']} errors */
export const toErrorList = (errors) =>
  Object.entries(errors).map(([field, text]) => ({ text, href: `#${field}` }))

/**
 * What a form shows: the values of its last rejected submission, if there was
 * one, and the list of their problems.
 *
 * @param {{ request: import('@hapi/hapi').Request, defaultValues: Record<string, string> }} params
 */
export const formViewOf = ({ request, defaultValues }) => {
  const state = takeFormState({ request, defaultValues })
  return {
    values: state.values,
    errors: state.errors,
    errorList: toErrorList(state.errors)
  }
}

/**
 * Sends a rejected submission back to the form it came from.
 *
 * @param {{ request: import('@hapi/hapi').Request, h: import('@hapi/hapi').ResponseToolkit, errors: FormState['errors'] }} params
 */
export function redirectToFormWithErrors({ request, h, errors }) {
  saveFormState({ request, state: { values: request.payload, errors } })
  return h.redirect(`${request.path}#`).code(statusCodes.redirectAfterPost)
}
