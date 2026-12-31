import { loadPageWithCookie } from './load-page.js'
import { signedInStaff } from './fixtures/base-prices.js'

/**
 * The page to load, with any cookie from an earlier response.
 * @typedef {object} LoadStaffPageParams
 * @property {import('@hapi/hapi').Server} server
 * @property {string} requestUrl
 * @property {string} [cookie]
 */

/**
 * Loads a page as the signed-in test staff member.
 *
 * @param {LoadStaffPageParams} params
 */
export const loadStaffPage = (params) =>
  loadPageWithCookie({ ...params, auth: signedInStaff })
