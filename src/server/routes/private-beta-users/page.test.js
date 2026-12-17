import { vi } from 'vitest'
import { audit } from '@defra/cdp-auditing'
import { getByLabelText, getByRole, getByText } from '@testing-library/dom'
import { http, HttpResponse } from 'msw'

import { loadStaffPage } from '#/test-utils/load-staff-page.js'
import { captureRequests } from '#/test-utils/msw-capture.js'
import { expectFormShowsRequestorAndJiraTicketProblems } from '#/test-utils/requestor-jira-ticket-problems.js'
import { signedInStaff } from '#/test-utils/fixtures/base-prices.js'
import {
  jiraTicketPage,
  opensInNewTab
} from '#/test-utils/fixtures/jira-ticket.js'
import {
  auditedSignedInStaff,
  emailWithNoAt,
  lowerCaseJiraTicket,
  newerPrivateBetaUser,
  olderPrivateBetaUser,
  privateBetaUserAuditActions,
  privateBetaUserBanners,
  privateBetaUserEmailMessages,
  validPrivateBetaUserForm
} from '#/test-utils/fixtures/private-beta-users.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { submitStaffForm } from '#/test-utils/submit-staff-form.js'
import {
  privateBetaUsersEndpoint,
  stubPrivateBetaUsers
} from '#/test-utils/stub-private-beta-users.js'

const listUrl = '/private-beta-users'
const addUrl = '/private-beta-users/add'
const removeUrl = `/private-beta-users/${newerPrivateBetaUser.id}/remove`
const userEndpoint = `${privateBetaUsersEndpoint}/${newerPrivateBetaUser.id}`
const listHeading = 'Private beta users'
const mswServer = setupMswServer()

describe('Private beta users pages', () => {
  const getServer = setupTestServer()

  describe('list', () => {
    it('shows each email address with who requested it and the Jira ticket', async () => {
      stubPrivateBetaUsers({
        mswServer,
        users: [newerPrivateBetaUser, olderPrivateBetaUser]
      })

      const { document } = await loadStaffPage({
        server: getServer(),
        requestUrl: listUrl
      })

      expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
        listHeading
      )
      expect(document.body).toHaveTextContent(newerPrivateBetaUser.email)
      expect(document.body).toHaveTextContent(newerPrivateBetaUser.requestor)
      expect(document.body).toHaveTextContent(olderPrivateBetaUser.email)
      expect(document.body).toHaveTextContent(olderPrivateBetaUser.requestor)
      const jiraLink = getByRole(document, 'link', {
        name: `${newerPrivateBetaUser.jiraTicket} ${opensInNewTab}`
      })
      expect(jiraLink).toHaveAttribute(
        'href',
        jiraTicketPage(newerPrivateBetaUser.jiraTicket)
      )
      expect(jiraLink).toHaveAttribute('target', '_blank')
      expect(jiraLink).toHaveAttribute('rel', 'noopener noreferrer')
    })

    it('shows who added each user and when', async () => {
      stubPrivateBetaUsers({ mswServer, users: [newerPrivateBetaUser] })

      const { document } = await loadStaffPage({
        server: getServer(),
        requestUrl: listUrl
      })

      expect(document.body).toHaveTextContent(
        `${newerPrivateBetaUser.createdByName} (${newerPrivateBetaUser.createdByEmail})`
      )
      expect(document.body).toHaveTextContent('10 Dec 2026 at 14:45')
    })

    it('links to add a user and to remove each one', async () => {
      stubPrivateBetaUsers({ mswServer, users: [newerPrivateBetaUser] })

      const { document } = await loadStaffPage({
        server: getServer(),
        requestUrl: listUrl
      })

      expect(
        getByRole(document, 'button', { name: 'Add a private beta user' })
      ).toHaveAttribute('href', addUrl)
      expect(
        getByRole(document, 'link', {
          name: new RegExp(`^Remove\\s*${newerPrivateBetaUser.email}$`)
        })
      ).toHaveAttribute('href', removeUrl)
    })

    it('says when the list is empty', async () => {
      stubPrivateBetaUsers({ mswServer, users: [] })

      const { document } = await loadStaffPage({
        server: getServer(),
        requestUrl: listUrl
      })

      expect(
        getByText(document, 'There are no private beta users on the list.')
      ).toBeInTheDocument()
    })

    it('shows a problem when the backend fails', async () => {
      mswServer.use(
        http.get(
          privateBetaUsersEndpoint,
          () => new HttpResponse(null, { status: 500 })
        )
      )

      const { document } = await loadStaffPage({
        server: getServer(),
        requestUrl: listUrl
      })

      expect(document.body).toHaveTextContent(
        'The list could not be loaded. Check the logs for details.'
      )
    })

    it.each([
      ['private-beta-user-added', privateBetaUserBanners.added],
      ['private-beta-user-removed', privateBetaUserBanners.removed],
      ['private-beta-user-duplicate', privateBetaUserBanners.duplicate],
      ['private-beta-user-not-found', privateBetaUserBanners.notFound],
      ['private-beta-user-error', privateBetaUserBanners.error]
    ])('shows the %s banner', async (notification, text) => {
      stubPrivateBetaUsers({ mswServer, users: [] })

      const { document } = await loadStaffPage({
        server: getServer(),
        requestUrl: `${listUrl}?notification=${notification}`
      })

      expect(getByRole(document, 'alert')).toHaveTextContent(text)
    })

    it.each(['constructor', '__proto__', 'not-a-banner'])(
      'rejects the unknown notification %s',
      async (notification) => {
        const response = await getServer().inject({
          method: 'GET',
          url: `${listUrl}?notification=${notification}`,
          auth: signedInStaff
        })

        expect(response.statusCode).toBe(400)
      }
    )
  })

  describe('add', () => {
    it('shows the three fields with a CSRF token', async () => {
      const { document } = await loadStaffPage({
        server: getServer(),
        requestUrl: addUrl
      })

      expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
        'Add a private beta user'
      )
      expect(getByLabelText(document, 'Email address')).toHaveValue('')
      expect(getByLabelText(document, 'Requester')).toHaveValue('')
      expect(getByLabelText(document, 'Jira ticket')).toHaveValue('')
      expect(
        document.querySelector('form input[name="csrfToken"]')
      ).toBeInTheDocument()
    })

    it('saves the address with the request details and who added it, then audits the addition', async () => {
      const requests = captureRequests({
        mswServer,
        method: 'post',
        url: privateBetaUsersEndpoint,
        respond: () => HttpResponse.json(newerPrivateBetaUser, { status: 201 })
      })

      const { response } = await submitStaffForm({
        server: getServer(),
        url: addUrl,
        payload: {
          ...validPrivateBetaUserForm,
          email: `  ${validPrivateBetaUserForm.email} `
        }
      })

      expect(response.statusCode).toBe(303)
      expect(response.headers.location).toBe(
        '/private-beta-users?notification=private-beta-user-added'
      )
      expect(requests).toHaveLength(1)
      expect(JSON.parse(requests[0].body)).toEqual({
        ...validPrivateBetaUserForm,
        createdByEmail: signedInStaff.credentials.email,
        createdByName: signedInStaff.credentials.displayName
      })
      expect(audit).toHaveBeenCalledWith({
        event: {
          category: 'admin',
          action: privateBetaUserAuditActions.added
        },
        context: {
          user: auditedSignedInStaff,
          email: validPrivateBetaUserForm.email,
          requestor: validPrivateBetaUserForm.requestor,
          jiraTicket: validPrivateBetaUserForm.jiraTicket
        }
      })
    })

    it('saves the requestor with angle brackets removed and the Jira ticket in upper case', async () => {
      const requests = captureRequests({
        mswServer,
        method: 'post',
        url: privateBetaUsersEndpoint,
        respond: () => HttpResponse.json(newerPrivateBetaUser, { status: 201 })
      })

      await submitStaffForm({
        server: getServer(),
        url: addUrl,
        payload: {
          ...validPrivateBetaUserForm,
          requestor: '<b>Ada</b> Lovelace',
          jiraTicket: lowerCaseJiraTicket
        }
      })

      const sent = JSON.parse(requests[0].body)
      expect(sent.requestor).toBe('bAda/b Lovelace')
      expect(sent.jiraTicket).toBe(validPrivateBetaUserForm.jiraTicket)
    })

    it.each([
      ['', privateBetaUserEmailMessages.missing],
      [emailWithNoAt, privateBetaUserEmailMessages.format]
    ])(
      'shows an error for "%s", keeps what was entered and saves nothing',
      async (email, message) => {
        const saved = vi.fn()
        mswServer.use(http.post(privateBetaUsersEndpoint, saved))
        const payload = { ...validPrivateBetaUserForm, email }

        const { response, cookie } = await submitStaffForm({
          server: getServer(),
          url: addUrl,
          payload
        })
        const { document } = await loadStaffPage({
          server: getServer(),
          requestUrl: addUrl,
          cookie
        })

        expect(response.statusCode).toBe(303)
        expect(response.headers.location).toBe(`${addUrl}#`)
        expect(getByRole(document, 'link', { name: message })).toHaveAttribute(
          'href',
          '#email'
        )
        expect(getByLabelText(document, 'Email address')).toHaveValue(email)
        expect(getByLabelText(document, 'Requester')).toHaveValue(
          validPrivateBetaUserForm.requestor
        )
        expect(saved).not.toHaveBeenCalled()
        expect(audit).not.toHaveBeenCalled()
      }
    )

    it('shows the problems with the requestor and the Jira ticket, and saves nothing', async () => {
      const saved = vi.fn()
      mswServer.use(http.post(privateBetaUsersEndpoint, saved))

      await expectFormShowsRequestorAndJiraTicketProblems({
        submitForm: (payload) =>
          submitStaffForm({
            server: getServer(),
            url: addUrl,
            payload: { ...validPrivateBetaUserForm, ...payload }
          }),
        formUrl: addUrl,
        server: getServer(),
        auth: signedInStaff
      })

      expect(saved).not.toHaveBeenCalled()
      expect(audit).not.toHaveBeenCalled()
    })

    it('tells the user when the email address is already on the list', async () => {
      mswServer.use(
        http.post(
          privateBetaUsersEndpoint,
          () => new HttpResponse(null, { status: 409 })
        )
      )

      const { response } = await submitStaffForm({
        server: getServer(),
        url: addUrl,
        payload: validPrivateBetaUserForm
      })

      expect(response.statusCode).toBe(303)
      expect(response.headers.location).toBe(
        '/private-beta-users?notification=private-beta-user-duplicate'
      )
      expect(audit).not.toHaveBeenCalled()
    })

    it('tells the user when the backend fails', async () => {
      mswServer.use(
        http.post(
          privateBetaUsersEndpoint,
          () => new HttpResponse(null, { status: 500 })
        )
      )

      const { response } = await submitStaffForm({
        server: getServer(),
        url: addUrl,
        payload: validPrivateBetaUserForm
      })

      expect(response.statusCode).toBe(303)
      expect(response.headers.location).toBe(
        '/private-beta-users?notification=private-beta-user-error'
      )
      expect(audit).not.toHaveBeenCalled()
    })

    it('does not take who is adding the user from the form', async () => {
      const { response } = await submitStaffForm({
        server: getServer(),
        url: addUrl,
        payload: {
          ...validPrivateBetaUserForm,
          createdByEmail: 'imposter@example.com'
        }
      })

      expect(response.statusCode).toBe(400)
    })
  })

  describe('remove', () => {
    const requestDetails = {
      requestor: olderPrivateBetaUser.requestor,
      jiraTicket: olderPrivateBetaUser.jiraTicket
    }

    it('asks for the request details, showing who will be removed', async () => {
      stubPrivateBetaUsers({
        mswServer,
        users: [newerPrivateBetaUser, olderPrivateBetaUser]
      })

      const { document } = await loadStaffPage({
        server: getServer(),
        requestUrl: removeUrl
      })

      expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
        'Remove this private beta user?'
      )
      expect(
        getByText(
          document,
          'This person will no longer be able to use the service.'
        )
      ).toBeInTheDocument()
      expect(
        getByText(document, newerPrivateBetaUser.email)
      ).toBeInTheDocument()
      expect(getByLabelText(document, 'Requester')).toHaveValue('')
      expect(getByLabelText(document, 'Jira ticket')).toHaveValue('')
      expect(
        getByRole(document, 'button', {
          name: 'Yes, remove this private beta user'
        })
      ).toBeInTheDocument()
      expect(
        document.querySelector('form input[name="csrfToken"]')
      ).toBeInTheDocument()
    })

    it('sends the user back to the list when the email address is no longer there', async () => {
      stubPrivateBetaUsers({ mswServer, users: [olderPrivateBetaUser] })

      const response = await getServer().inject({
        method: 'GET',
        url: removeUrl,
        auth: signedInStaff
      })

      expect(response.statusCode).toBe(302)
      expect(response.headers.location).toBe(
        '/private-beta-users?notification=private-beta-user-not-found'
      )
    })

    it('shows a problem page when the list cannot be loaded', async () => {
      mswServer.use(
        http.get(
          privateBetaUsersEndpoint,
          () => new HttpResponse(null, { status: 500 })
        )
      )

      const response = await getServer().inject({
        method: 'GET',
        url: removeUrl,
        auth: signedInStaff
      })

      expect(response.statusCode).toBe(502)
    })

    it('removes the user with the request details, and audits who removed them and why', async () => {
      mswServer.use(
        http.delete(userEndpoint, () => HttpResponse.json(newerPrivateBetaUser))
      )

      const { response } = await submitStaffForm({
        server: getServer(),
        url: removeUrl,
        payload: requestDetails
      })

      expect(response.statusCode).toBe(303)
      expect(response.headers.location).toBe(
        '/private-beta-users?notification=private-beta-user-removed'
      )
      expect(audit).toHaveBeenCalledWith({
        event: {
          category: 'admin',
          action: privateBetaUserAuditActions.removed
        },
        context: {
          user: auditedSignedInStaff,
          email: newerPrivateBetaUser.email,
          ...requestDetails
        }
      })
    })

    it('shows the problems with the requestor and the Jira ticket, and removes nothing', async () => {
      stubPrivateBetaUsers({ mswServer, users: [newerPrivateBetaUser] })
      const removing = vi.fn()
      mswServer.use(http.delete(userEndpoint, removing))

      await expectFormShowsRequestorAndJiraTicketProblems({
        submitForm: (payload) =>
          submitStaffForm({ server: getServer(), url: removeUrl, payload }),
        formUrl: removeUrl,
        server: getServer(),
        auth: signedInStaff
      })

      expect(removing).not.toHaveBeenCalled()
      expect(audit).not.toHaveBeenCalled()
    })

    it.each([
      [404, 'private-beta-user-not-found'],
      [500, 'private-beta-user-error']
    ])(
      'shows the right problem when the backend answers %i',
      async (status, notification) => {
        mswServer.use(
          http.delete(userEndpoint, () => new HttpResponse(null, { status }))
        )

        const { response } = await submitStaffForm({
          server: getServer(),
          url: removeUrl,
          payload: requestDetails
        })

        expect(response.statusCode).toBe(303)
        expect(response.headers.location).toBe(
          `/private-beta-users?notification=${notification}`
        )
        expect(audit).not.toHaveBeenCalled()
      }
    )

    it.each(['first', '99999999999'])('rejects the id %s', async (id) => {
      const { response } = await submitStaffForm({
        server: getServer(),
        url: `/private-beta-users/${id}/remove`
      })

      expect(response.statusCode).toBe(400)
    })
  })
})
