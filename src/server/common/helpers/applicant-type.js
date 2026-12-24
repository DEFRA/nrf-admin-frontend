const relationshipLabels = { employee: 'Employee', agent: 'Agent' }

/**
 * How the user who completed request to use relates to the developer: an
 * agent or employee of an organisation, or an individual with none.
 * @param {import('#/server/common/types/quote.js').Organisation | null} [organisation]
 * @returns {string}
 */
export const applicantTypeText = (organisation) =>
  relationshipLabels[organisation?.relationshipType] ?? 'Individual'
