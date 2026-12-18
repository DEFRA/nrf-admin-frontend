/**
 * A banner shown on a list page after a save.
 * @typedef {object} NotificationBanner
 * @property {'success'} [type] Left out for a problem banner
 * @property {string} [titleText] The problem banner's heading
 * @property {string} text
 */

/**
 * Picks the banner to show once the backend has answered a save.
 *
 * @param {object} params
 * @param {Partial<import('./nrf-backend.js').BackendFailure>} params.result The backend call's result
 * @param {string} params.success Notification key when the call worked
 * @param {string} params.failure Notification key for a failure that has no key of its own
 * @param {Record<number, string>} [params.byStatus] Notification keys for the statuses the backend answers a save with
 * @returns {string} A notification key
 */
export function notificationFor({ result, success, failure, byStatus = {} }) {
  if (!result.error) {
    return success
  }
  return byStatus[result.statusCode] ?? failure
}
