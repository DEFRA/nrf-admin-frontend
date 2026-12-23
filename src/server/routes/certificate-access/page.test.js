import { INTERNAL_STAFF_ACCESS_TYPES } from '@defra/nrf-library'
import { vi } from 'vitest'
import { audit } from '@defra/cdp-auditing'
import { getByLabelText, getByRole, getByText } from '@testing-library/dom'
import { http, HttpResponse } from 'msw'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { loadPage, loadPageWithCookie } from '#/test-utils/load-page.js'
import { submitForm } from '#/test-utils/submit-form.js'
import {
  newerAccess,
  olderAccess,
  defaultAllowedEmailsText,
  disallowedStaffEmails
} from '#/test-utils/fixtures/certificate-access.js'
import { signedInStaff } from '#/test-utils/fixtures/base-prices.js'
import { config } from '#/config/config.js'

vi.mock('@defra/cdp-auditing', () => ({
  audit: vi.fn(),
  enableAuditing: vi.fn()
}))

const auditedAdmin = {
  id: signedInStaff.credentials.id,
  name: signedInStaff.credentials.displayName,
  email: signedInStaff.credentials.email
}
const listUrl = '/certificate-access'
const addUrl = '/certificate-access/add'
const removeUrl = `/certificate-access/${newerAccess.id}/remove`
const endpoint = `${config.get('backend.apiUrl')}/internal-staff-access`
const mswServer = setupMswServer()

const stubList = (...people) =>
  mswServer.use(http.get(endpoint, () => HttpResponse.json(people)))

describe('Commitment certificate access pages', () => {
  const getServer = setupTestServer()

  const submit = (url, payload = {}, cookie) =>
    submitForm({
      server: getServer(),
      url,
      payload,
      auth: signedInStaff,
      cookie
    })

  describe('list', () => {
    it('shows each email with who added it and when', async () => {
      stubList(newerAccess, olderAccess)

      const document = await loadPage({
        requestUrl: listUrl,
        server: getServer(),
        auth: signedInStaff
      })

      expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
        'Commitment certificate access'
      )
      expect(document.body).toHaveTextContent(newerAccess.email)
      expect(document.body).toHaveTextContent(
        `${newerAccess.createdByName} (${newerAccess.createdByEmail})`
      )
      expect(document.body).toHaveTextContent('1 Dec 2026 at 09:30')
      expect(document.body).toHaveTextContent(olderAccess.email)
      expect(document.body).toHaveTextContent(
        `${olderAccess.createdByName} (${olderAccess.createdByEmail})`
      )
      expect(
        getByRole(document, 'link', {
          name: new RegExp(`^Remove\\s*${newerAccess.email}$`)
        })
      ).toHaveAttribute('href', removeUrl)
      expect(
        getByRole(document, 'button', { name: 'Add an email address' })
      ).toHaveAttribute('href', addUrl)
    })

    it('says when the list is empty', async () => {
      stubList()

      const document = await loadPage({
        requestUrl: listUrl,
        server: getServer(),
        auth: signedInStaff
      })

      expect(
        getByText(document, 'There are no email addresses on the list.')
      ).toBeInTheDocument()
    })

    it('shows a problem when the backend fails', async () => {
      mswServer.use(
        http.get(endpoint, () => new HttpResponse(null, { status: 500 }))
      )

      const document = await loadPage({
        requestUrl: listUrl,
        server: getServer(),
        auth: signedInStaff
      })

      expect(document.body).toHaveTextContent('The list could not be loaded')
    })

    it.each([
      ['access-added', 'Email address added.'],
      ['access-removed', 'Email address removed.'],
      ['access-duplicate', 'That email address is already on the list.'],
      ['access-not-found', 'That email address is no longer on the list.'],
      ['access-error', 'The change was not saved. Check the logs for details.']
    ])('shows the %s banner', async (notification, text) => {
      stubList()

      const document = await loadPage({
        requestUrl: `${listUrl}?notification=${notification}`,
        server: getServer(),
        auth: signedInStaff
      })

      expect(getByRole(document, 'alert')).toHaveTextContent(text)
    })

    it('asks the backend for the commitment certificate list', async () => {
      let accessType
      mswServer.use(
        http.get(endpoint, ({ request }) => {
          accessType = new URL(request.url).searchParams.get('accessType')
          return HttpResponse.json([])
        })
      )

      await loadPage({
        requestUrl: listUrl,
        server: getServer(),
        auth: signedInStaff
      })

      expect(accessType).toBe(INTERNAL_STAFF_ACCESS_TYPES.commitmentCertificate)
    })
  })

  describe('add', () => {
    it('shows the email field with a CSRF token', async () => {
      const document = await loadPage({
        requestUrl: addUrl,
        server: getServer(),
        auth: signedInStaff
      })

      expect(getByLabelText(document, 'Add an email address')).toHaveValue('')
      expect(
        document.querySelector('form input[name="csrfToken"]')
      ).toBeInTheDocument()
    })

    it('names the allowed emails in the hint', async () => {
      const document = await loadPage({
        requestUrl: addUrl,
        server: getServer(),
        auth: signedInStaff
      })

      expect(document.querySelector('#email-hint')).toHaveTextContent(
        `The person's Defra ID email address, ending in ${defaultAllowedEmailsText}.`
      )
    })

    it('saves the email with who added it, audits it and shows the list', async () => {
      let sent
      mswServer.use(
        http.post(endpoint, async ({ request }) => {
          sent = await request.json()
          return HttpResponse.json(newerAccess, { status: 201 })
        })
      )

      const { response } = await submit(addUrl, {
        email: `  ${newerAccess.email} `
      })

      expect(response.statusCode).toBe(303)
      expect(response.headers.location).toBe(
        '/certificate-access?notification=access-added'
      )
      expect(sent).toEqual({
        accessType: INTERNAL_STAFF_ACCESS_TYPES.commitmentCertificate,
        email: newerAccess.email,
        createdByEmail: newerAccess.createdByEmail,
        createdByName: newerAccess.createdByName
      })
      expect(audit).toHaveBeenCalledWith({
        event: { category: 'admin', action: 'add-certificate-access' },
        context: {
          user: auditedAdmin,
          staffEmail: newerAccess.email
        }
      })
    })

    it.each([
      ['', 'Enter an email address'],
      [
        'not-an-email',
        'Enter an email address in the correct format, like name@defra.gov.uk'
      ],
      [
        disallowedStaffEmails[0],
        `Enter an email address ending in ${defaultAllowedEmailsText}`
      ]
    ])(
      'shows an error for "%s", keeps the value and saves nothing',
      async (email, message) => {
        const saved = vi.fn()
        mswServer.use(http.post(endpoint, saved))

        const { response, cookie } = await submit(addUrl, { email })
        const { document } = await loadPageWithCookie({
          requestUrl: addUrl,
          server: getServer(),
          auth: signedInStaff,
          cookie
        })

        expect(response.statusCode).toBe(303)
        expect(response.headers.location).toBe(`${addUrl}#`)
        expect(getByRole(document, 'link', { name: message })).toHaveAttribute(
          'href',
          '#email'
        )
        expect(getByLabelText(document, 'Add an email address')).toHaveValue(
          email
        )
        expect(saved).not.toHaveBeenCalled()
        expect(audit).not.toHaveBeenCalled()
      }
    )

    it('tells the user when the email is already on the list', async () => {
      mswServer.use(
        http.post(endpoint, () => new HttpResponse(null, { status: 409 }))
      )

      const { response } = await submit(addUrl, {
        email: newerAccess.email
      })

      expect(response.headers.location).toBe(
        '/certificate-access?notification=access-duplicate'
      )
      expect(audit).not.toHaveBeenCalled()
    })

    it('tells the user when the backend fails', async () => {
      mswServer.use(
        http.post(endpoint, () => new HttpResponse(null, { status: 500 }))
      )

      const { response } = await submit(addUrl, {
        email: newerAccess.email
      })

      expect(response.headers.location).toBe(
        '/certificate-access?notification=access-error'
      )
      expect(audit).not.toHaveBeenCalled()
    })
  })

  describe('remove', () => {
    it('asks the user to confirm, showing the email', async () => {
      stubList(newerAccess, olderAccess)

      const document = await loadPage({
        requestUrl: removeUrl,
        server: getServer(),
        auth: signedInStaff
      })

      expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
        'Remove this email address?'
      )
      expect(document.body).toHaveTextContent(newerAccess.email)
      expect(
        getByRole(document, 'button', {
          name: 'Yes, remove this email address'
        })
      ).toBeInTheDocument()
      expect(
        document.querySelector('form input[name="csrfToken"]')
      ).toBeInTheDocument()
    })

    it('sends the user back to the list when the email is no longer there', async () => {
      stubList(olderAccess)

      const response = await getServer().inject({
        method: 'GET',
        url: removeUrl,
        auth: signedInStaff
      })

      expect(response.statusCode).toBe(302)
      expect(response.headers.location).toBe(
        '/certificate-access?notification=access-not-found'
      )
    })

    it('shows a problem page when the list cannot be loaded', async () => {
      mswServer.use(
        http.get(endpoint, () => new HttpResponse(null, { status: 500 }))
      )

      const response = await getServer().inject({
        method: 'GET',
        url: removeUrl,
        auth: signedInStaff
      })

      expect(response.statusCode).toBe(502)
    })

    it('removes the email and audits who removed it', async () => {
      mswServer.use(
        http.delete(`${endpoint}/${newerAccess.id}`, () =>
          HttpResponse.json(newerAccess)
        )
      )

      const { response } = await submit(removeUrl)

      expect(response.statusCode).toBe(303)
      expect(response.headers.location).toBe(
        '/certificate-access?notification=access-removed'
      )
      expect(audit).toHaveBeenCalledWith({
        event: { category: 'admin', action: 'remove-certificate-access' },
        context: {
          user: auditedAdmin,
          staffEmail: newerAccess.email
        }
      })
    })

    it.each([
      [404, 'access-not-found'],
      [500, 'access-error']
    ])(
      'shows the right problem when the backend answers %i',
      async (status, notification) => {
        mswServer.use(
          http.delete(
            `${endpoint}/${newerAccess.id}`,
            () => new HttpResponse(null, { status })
          )
        )

        const { response } = await submit(removeUrl)

        expect(response.headers.location).toBe(
          `/certificate-access?notification=${notification}`
        )
        expect(audit).not.toHaveBeenCalled()
      }
    )

    it('rejects an id that is not a number', async () => {
      const { response } = await submit('/certificate-access/abc/remove')

      expect(response.statusCode).toBe(400)
    })
  })
})
