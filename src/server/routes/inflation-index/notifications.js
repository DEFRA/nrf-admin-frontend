import { statusCodes } from '#/server/common/constants/status-codes.js'
import { inflationIndexPath } from './constants.js'

const problemTitle = 'There is a problem'
const errorNotification = 'inflation-index-error'

/** @type {Record<string, import('#/server/common/helpers/notification-for.js').NotificationBanner>} */
export const notifications = {
  'inflation-index-added': {
    type: 'success',
    text: 'Inflation index added.'
  },
  'inflation-index-changed': {
    type: 'success',
    text: 'Inflation index changed.'
  },
  'inflation-index-deleted': {
    type: 'success',
    text: 'Inflation index deleted. The existing inflation index will continue to apply.'
  },
  'inflation-index-year-exists': {
    titleText: problemTitle,
    text: "You can't add an inflation index for that year because one already exists."
  },
  'inflation-index-all-years-taken': {
    titleText: problemTitle,
    text: "You can't add an inflation index because every year already has one."
  },
  'inflation-index-taken-effect': {
    titleText: problemTitle,
    text: 'An inflation index can only be changed or deleted before its charging year begins.'
  },
  'inflation-index-in-use': {
    titleText: problemTitle,
    text: 'The inflation index was not deleted because it has been used to price a quote.'
  },
  'inflation-index-not-found': {
    titleText: problemTitle,
    text: 'That inflation index no longer exists.'
  },
  'inflation-index-error': {
    titleText: problemTitle,
    text: 'The inflation index was not saved. Check the logs for details.'
  }
}

/**
 * Picks the banner to show once the impact assessor has answered a save.
 *
 * @param {object} params
 * @param {{ error?: string, statusCode?: number }} params.result
 * @param {string} params.success Notification key when the save worked
 * @param {Record<number, string>} [params.byStatus] Notification keys for statuses the impact assessor can reject with
 * @returns {string} A key of `notifications`
 */
export function notificationFor({ result, success, byStatus = {} }) {
  if (!result.error) {
    return success
  }
  return byStatus[result.statusCode] ?? errorNotification
}

export const yearExistsStatus = {
  [statusCodes.conflict]: 'inflation-index-year-exists'
}

export const takenEffectStatus = {
  [statusCodes.conflict]: 'inflation-index-taken-effect',
  [statusCodes.notFound]: 'inflation-index-not-found'
}

// A 409 can mean the year began (taken effect) or the index priced a quote
// (in use); the impact assessor's error code says which.
const deleteConflictNotifications = {
  inflation_index_taken_effect: 'inflation-index-taken-effect',
  inflation_index_in_use: 'inflation-index-in-use'
}

/**
 * Maps the impact assessor's answer to a delete, telling the two 409s apart.
 *
 * @param {object} params
 * @param {Partial<import('#/server/common/services/impact-assessor.js').ImpactAssessorFailure>} params.result
 * @returns {string} A key of `notifications`
 */
export function notificationForDelete({ result }) {
  if (!result.error) {
    return 'inflation-index-deleted'
  }
  if (result.statusCode === statusCodes.conflict) {
    return deleteConflictNotifications[result.code] ?? errorNotification
  }
  if (result.statusCode === statusCodes.notFound) {
    return 'inflation-index-not-found'
  }
  return errorNotification
}

/**
 * @param {object} params
 * @param {import('@hapi/hapi').ResponseToolkit} params.h
 * @param {string} params.notification A key of `notifications`
 */
export const redirectToList = ({ h, notification }) =>
  h.redirect(`${inflationIndexPath}?notification=${notification}`)
