export const privateBetaUsersPath = '/private-beta-users'
export const addPrivateBetaUserPath = `${privateBetaUsersPath}/add`
export const removePrivateBetaUserPath = (id) =>
  `${privateBetaUsersPath}/${id}/remove`

export const listErrorMessage =
  'The list could not be loaded. Check the logs for details.'
