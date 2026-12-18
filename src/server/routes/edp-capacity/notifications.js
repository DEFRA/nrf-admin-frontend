/** @typedef {import('#/server/common/helpers/notification-for.js').NotificationBanner} NotificationBanner */

/** @type {Record<string, NotificationBanner>} */
export const notifications = {
  'capacity-changed': { type: 'success', text: 'Capacity changed.' },
  'capacity-error': {
    titleText: 'There is a problem',
    text: 'The capacity was not changed. Check the logs for details.'
  }
}
