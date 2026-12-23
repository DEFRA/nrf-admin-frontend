/**
 * The text of an EDP's row in the EDP capacity table.
 *
 * @param {object} params
 * @param {import('#/server/common/services/impact-assessor-edps.js').Edp} params.edp
 * @param {string} params.original the original capacity as shown
 * @param {string | number} params.remaining the remaining capacity as shown
 * @returns {string}
 */
export const edpRowText = ({ edp, original, remaining }) =>
  `${edp.name} ${original} (change the capacity of ${edp.name}) ${remaining}`
