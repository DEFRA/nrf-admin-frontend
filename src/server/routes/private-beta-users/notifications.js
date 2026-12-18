import { statusCodes } from '#/server/common/constants/status-codes.js'
import { privateBetaUsersPath } from './constants.js'

const problemTitle = 'There is a problem'

/** @type {Record<string, import('#/server/common/helpers/notification-for.js').NotificationBanner>} */
export const notifications = {
  'private-beta-user-added': {
    type: 'success',
    text: 'Private beta user added.'
  },
  'private-beta-user-removed': {
    type: 'success',
    text: 'Private beta user removed.'
  },
  'private-beta-user-duplicate': {
    titleText: problemTitle,
    text: 'That email address is already on the list.'
  },
  'private-beta-user-not-found': {
    titleText: problemTitle,
    text: 'That email address is no longer on the list.'
  },
  'private-beta-user-error': {
    titleText: problemTitle,
    text: 'The change was not saved. Check the logs for details.'
  }
}

export const duplicateStatus = {
  [statusCodes.conflict]: 'private-beta-user-duplicate'
}

export const notFoundStatus = {
  [statusCodes.notFound]: 'private-beta-user-not-found'
}

/**
 * The banner the query string asks for, if it names one.
 *
 * @param {string | undefined} notification
 * @returns {import('#/server/common/helpers/notification-for.js').NotificationBanner | undefined}
 */
export const bannerFor = (notification) =>
  notification && Object.hasOwn(notifications, notification)
    ? notifications[notification]
    : undefined

/**
 * @param {{ h: import('@hapi/hapi').ResponseToolkit, notification: string }} params notification is a key of `notifications`
 */
export const redirectToList = ({ h, notification }) =>
  h.redirect(`${privateBetaUsersPath}?notification=${notification}`)
