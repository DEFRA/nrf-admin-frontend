import { statusCodes } from '#/server/common/constants/status-codes.js'
import { certificateAccessPath } from './constants.js'

const problemTitle = 'There is a problem'

/** @type {Record<string, import('#/server/common/helpers/notification-for.js').NotificationBanner>} */
export const notifications = {
  'access-added': { type: 'success', text: 'Email address added.' },
  'access-removed': { type: 'success', text: 'Email address removed.' },
  'access-duplicate': {
    titleText: problemTitle,
    text: 'That email address is already on the list.'
  },
  'access-not-found': {
    titleText: problemTitle,
    text: 'That email address is no longer on the list.'
  },
  'access-error': {
    titleText: problemTitle,
    text: 'The change was not saved. Check the logs for details.'
  }
}

/**
 * @param {object} params
 * @param {{ error?: string, statusCode?: number }} params.result
 * @param {string} params.success Notification key when the call worked
 * @param {Record<number, string>} [params.byStatus] Notification keys for statuses the backend can reject with
 * @returns {string} A key of `notifications`
 */
export function notificationFor({ result, success, byStatus = {} }) {
  if (!result.error) {
    return success
  }
  return byStatus[result.statusCode] ?? 'access-error'
}

export const duplicateStatus = { [statusCodes.conflict]: 'access-duplicate' }
export const notFoundStatus = { [statusCodes.notFound]: 'access-not-found' }

/**
 * @param {object} params
 * @param {import('@hapi/hapi').ResponseToolkit} params.h
 * @param {string} params.notification A key of `notifications`
 */
export const redirectToList = ({ h, notification }) =>
  h.redirect(`${certificateAccessPath}?notification=${notification}`)
