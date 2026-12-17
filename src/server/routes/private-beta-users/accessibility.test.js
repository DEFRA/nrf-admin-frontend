// @vitest-environment jsdom
import { http, HttpResponse } from 'msw'

import { signedInStaff } from '#/test-utils/fixtures/base-prices.js'
import {
  emailWithNoAt,
  newerPrivateBetaUser,
  olderPrivateBetaUser
} from '#/test-utils/fixtures/private-beta-users.js'
import { runAxeChecks } from '#/test-utils/axe-helper.js'
import { loadPage } from '#/test-utils/load-page.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { submitStaffForm } from '#/test-utils/submit-staff-form.js'
import { privateBetaUsersEndpoint } from '#/test-utils/stub-private-beta-users.js'

setupMswServer(
  http.get(privateBetaUsersEndpoint, () =>
    HttpResponse.json([newerPrivateBetaUser, olderPrivateBetaUser])
  )
)

describe.each([
  ['private beta users page', '/private-beta-users'],
  [
    'private beta users page with a notification',
    '/private-beta-users?notification=private-beta-user-error'
  ],
  ['add private beta user page', '/private-beta-users/add'],
  [
    'remove private beta user page',
    `/private-beta-users/${newerPrivateBetaUser.id}/remove`
  ]
])('The %s accessibility checks', (_name, requestUrl) => {
  const getServer = setupTestServer()

  it('should have no HTML accessibility issues', async () => {
    const document = await loadPage({
      requestUrl,
      server: getServer(),
      auth: signedInStaff
    })

    await runAxeChecks(document.documentElement)
  })
})

describe.each([
  [
    'add private beta user page with errors',
    '/private-beta-users/add',
    { email: emailWithNoAt, requestor: '', jiraTicket: '' }
  ],
  [
    'remove private beta user page with errors',
    `/private-beta-users/${newerPrivateBetaUser.id}/remove`,
    { requestor: '', jiraTicket: '' }
  ]
])('The %s accessibility checks', (_name, requestUrl, payload) => {
  const getServer = setupTestServer()

  it('should have no HTML accessibility issues', async () => {
    const { cookie } = await submitStaffForm({
      server: getServer(),
      url: requestUrl,
      payload
    })

    const document = await loadPage({
      requestUrl,
      server: getServer(),
      auth: signedInStaff,
      cookie
    })

    await runAxeChecks(document.documentElement)
  })
})
