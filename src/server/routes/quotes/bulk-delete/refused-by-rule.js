import { deleteBlockReasons } from '#/server/common/helpers/can-delete-quote.js'
import { homeNotifications } from '../../home/notifications.js'

/**
 * @param {import('#/server/common/types/quote.js').QuoteWithDeleteEligibility[]} quotes
 * @returns {number} how many cannot be deleted because of their commitment certificate
 */
export const countCommitted = (quotes) =>
  quotes.filter(
    (quote) =>
      quote.deleteBlockReason === deleteBlockReasons.commitmentCertificate
  ).length

/**
 * The list page's banner when a rule refused every quote left out: the
 * commitment certificate as the reason when it refused them all, and the
 * approved-address reason when it and the approved-address rule each refused
 * some, as neither rule refuses a quote that has an approved email.
 * @param {object} params
 * @param {number} params.committed - quotes refused for their commitment certificate
 * @param {number} params.refused - every quote a rule refused
 * @param {string} params.whenNoneCommitted - the banner when no certificate was involved
 * @returns {string} the banner's notification key
 */
export const refusedByRuleNotification = ({
  committed,
  refused,
  whenNoneCommitted
}) => {
  if (committed === 0) {
    return whenNoneCommitted
  }

  return committed === refused
    ? homeNotifications.quotesDeleteCommitted
    : homeNotifications.quotesDeleteNotEligible
}
