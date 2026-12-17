import { loadPageWithCookie } from './load-page.js'
import { signedInStaff } from './fixtures/base-prices.js'

/**
 * Loads a page as the signed-in test staff member.
 *
 * @param {{ server: import('@hapi/hapi').Server, requestUrl: string, cookie?: string }} params
 */
export const loadStaffPage = (params) =>
  loadPageWithCookie({ ...params, auth: signedInStaff })
