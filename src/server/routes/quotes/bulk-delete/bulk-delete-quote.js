import { statusCodes } from '#/server/common/constants/status-codes.js'
import { deleteQuote } from '../../quote/delete/delete-quote.js'
import { getQuotes } from '../../home/get-quotes.js'
import { countCommitted } from './refused-by-rule.js'

/**
 * The outcome of a bulk delete.
 * @typedef {object} BulkDeleteOutcome
 * @property {number} deleted
 * @property {number} failed - every selected quote that was not deleted
 * @property {number} notEligible - the quotes refused because they have a commitment certificate or by the approved-address rule, and those the backend does not know, as distinct from server faults
 * @property {number} committed - of those, the quotes refused because they have a commitment certificate
 * @property {number} unknown - of those, the references the backend does not know, which no rule refused
 */

/**
 * @param {object} params
 * @param {string[]} params.references - every selected NRL reference
 * @param {import('#/server/common/types/quote.js').QuoteWithDeleteEligibility[]} params.selected - the selected quotes the backend knows
 * @param {string[]} params.deletable - the references a delete was sent for
 * @param {Array<{ deleted: boolean, statusCode?: number }>} params.results - what each of those deletes answered
 * @returns {BulkDeleteOutcome}
 */
const countOutcome = ({ references, selected, deletable, results }) => {
  const deleted = results.filter((result) => result.deleted).length
  // A quote given a commitment certificate since the list was read is kept
  // by the backend, like one the list already said it keeps
  const refusedByBackend = results.filter(
    (result) => result.statusCode === statusCodes.conflict
  ).length

  return {
    deleted,
    failed: references.length - deleted,
    notEligible: references.length - deletable.length + refusedByBackend,
    committed: countCommitted(selected) + refusedByBackend,
    unknown: references.filter(
      (reference) => !selected.some((quote) => quote.reference === reference)
    ).length
  }
}

/**
 * Deletes each quote via the backend delete endpoint. A quote the backend
 * keeps, or this app's approved-address rule refuses, is filtered out before
 * anything is sent — and when the quotes cannot be fetched, nothing is deleted
 * at all (fail safe). Failures are counted rather than thrown so one bad quote
 * does not block the rest.
 *
 * @param {string[]} references - NRL references, e.g. ['NRL-000001']
 * @returns {Promise<BulkDeleteOutcome>}
 */
export async function deleteQuotes(references) {
  const { quotes, errorMessage } = await getQuotes()
  if (errorMessage) {
    return {
      deleted: 0,
      failed: references.length,
      notEligible: 0,
      committed: 0,
      unknown: 0
    }
  }

  const selected = (quotes ?? []).filter((quote) =>
    references.includes(quote.reference)
  )
  const eligibleReferences = new Set(
    selected
      .filter((quote) => quote.deleteEligible)
      .map((quote) => quote.reference)
  )
  const deletable = references.filter((reference) =>
    eligibleReferences.has(reference)
  )

  const outcomes = await Promise.allSettled(
    deletable.map((reference) => deleteQuote(reference))
  )
  // deleteQuote catches its own backend errors, but allSettled keeps one
  // unexpected rejection from cutting the remaining deletes short — a
  // rejected outcome just counts as a failed quote
  const results = outcomes.map((outcome) =>
    outcome.status === 'fulfilled' ? outcome.value : { deleted: false }
  )

  return countOutcome({ references, selected, deletable, results })
}
