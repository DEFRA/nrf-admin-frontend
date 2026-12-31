import { signedInStaff } from './fixtures/base-prices.js'
import { submitForm } from './submit-form.js'

/**
 * The form to submit, with any cookie from an earlier response.
 * @typedef {object} SubmitStaffFormParams
 * @property {import('@hapi/hapi').Server} server
 * @property {string} url
 * @property {Record<string, string>} [payload]
 * @property {string} [cookie]
 */

/**
 * Submits a form as the signed-in test staff member.
 *
 * @param {SubmitStaffFormParams} params
 */
export const submitStaffForm = ({ server, url, payload, cookie }) =>
  submitForm({ server, url, payload, auth: signedInStaff, cookie })
