/**
 * Who saved a record, as the impact assessor stores it.
 * @typedef {object} StaffDetails
 * @property {string} staffId
 * @property {string} staffFullName
 * @property {string} staffEmail
 */

/**
 * The signed-in user's details, as the impact assessor records them against a
 * saved record. Read from the session so they cannot be set from the form.
 *
 * @param {import('@hapi/hapi').Request} request
 * @returns {StaffDetails}
 */
export function getStaffDetails(request) {
  const { id, displayName, email } = request.auth.credentials
  return { staffId: id, staffFullName: displayName, staffEmail: email }
}
