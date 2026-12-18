import { signedInStaff } from './fixtures/base-prices.js'
import { submitForm } from './submit-form.js'

/**
 * Submits a form as the signed-in test staff member.
 *
 * @param {{ server: import('@hapi/hapi').Server, url: string, payload?: Record<string, string>, cookie?: string }} params
 */
export const submitStaffForm = ({ server, url, payload, cookie }) =>
  submitForm({ server, url, payload, auth: signedInStaff, cookie })
