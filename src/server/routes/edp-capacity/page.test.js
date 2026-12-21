import { getByLabelText, getByRole, getAllByRole } from '@testing-library/dom'
import { http, HttpResponse } from 'msw'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { loadPage, loadPageWithCookie } from '#/test-utils/load-page.js'
import { submitForm } from '#/test-utils/submit-form.js'
import { signedInStaff } from '#/test-utils/fixtures/base-prices.js'
import {
  notAWholeNumber,
  raisedCapacity,
  secondEdp,
  testEdp
} from '#/test-utils/fixtures/edps.js'
import { config } from '#/config/config.js'

const apiUrl = config.get('impactAssessor.apiUrl')
const edpsEndpoint = `${apiUrl}/edps`
const capacityEndpoint = `${apiUrl}/test/edps/${testEdp.id}/capacity`
const changeUrl = `/edp-capacity/${testEdp.id}/change`
const mswServer = setupMswServer()

const stubEdps = () =>
  mswServer.use(
    http.get(edpsEndpoint, () => HttpResponse.json([testEdp, secondEdp])),
    http.get(`${edpsEndpoint}/${testEdp.id}`, () => HttpResponse.json(testEdp)),
    http.get(
      `${edpsEndpoint}/99`,
      () => new HttpResponse(null, { status: 404 })
    )
  )

describe('EDP capacity pages', () => {
  const getServer = setupTestServer()

  describe('list', () => {
    const loadList = (query = '') =>
      loadPage({
        requestUrl: `/edp-capacity${query}`,
        server: getServer(),
        auth: signedInStaff
      })

    it('lists each EDP with its capacity and a link to change it', async () => {
      stubEdps()

      const document = await loadList()
      const rows = getAllByRole(document, 'row').slice(1)

      expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
        'EDP capacity'
      )
      expect(
        rows.map((row) => row.textContent.replace(/\s+/g, ' ').trim())
      ).toEqual([
        `${testEdp.name} 15,780 Change the capacity of ${testEdp.name}`,
        `${secondEdp.name} 500 Change the capacity of ${secondEdp.name}`
      ])
      expect(
        getByRole(document, 'link', {
          name: new RegExp(`^Change\\s*the capacity of ${testEdp.name}$`)
        })
      ).toHaveAttribute('href', changeUrl)
    })

    it('says when the EDPs could not be loaded', async () => {
      mswServer.use(
        http.get(edpsEndpoint, () => new HttpResponse(null, { status: 500 }))
      )

      const document = await loadList()

      expect(getByRole(document, 'alert')).toHaveTextContent(
        'The EDPs could not be loaded. Check the logs for details.'
      )
    })

    it.each([
      ['capacity-changed', 'Capacity changed.'],
      [
        'capacity-error',
        'The capacity was not changed. Check the logs for details.'
      ]
    ])('shows the %s banner', async (notification, text) => {
      stubEdps()

      const document = await loadList(`?notification=${notification}`)

      expect(getByRole(document, 'alert')).toHaveTextContent(text)
    })
  })

  describe('change', () => {
    it('fills the form with the EDP capacity', async () => {
      stubEdps()

      const document = await loadPage({
        requestUrl: changeUrl,
        server: getServer(),
        auth: signedInStaff
      })

      expect(
        getByLabelText(document, `Change the capacity of ${testEdp.name}`)
      ).toHaveValue(String(testEdp.capacity))
    })

    it('returns a 404 page for an EDP that does not exist', async () => {
      stubEdps()

      const response = await getServer().inject({
        method: 'GET',
        url: '/edp-capacity/99/change',
        auth: signedInStaff
      })

      expect(response.statusCode).toBe(404)
    })

    it('saves the capacity and says so', async () => {
      let sent
      mswServer.use(
        http.put(capacityEndpoint, async ({ request }) => {
          sent = await request.json()
          return HttpResponse.json({
            ...testEdp,
            capacity: raisedCapacity.value
          })
        })
      )

      const { response } = await submitForm({
        server: getServer(),
        url: changeUrl,
        payload: { capacity: raisedCapacity.typed },
        auth: signedInStaff
      })

      expect(response.statusCode).toBe(303)
      expect(response.headers.location).toBe(
        '/edp-capacity?notification=capacity-changed'
      )
      expect(sent).toEqual({ capacity: raisedCapacity.value })
    })

    it('shows the problem and keeps what was typed when the capacity is invalid', async () => {
      stubEdps()
      const { response, cookie } = await submitForm({
        server: getServer(),
        url: changeUrl,
        payload: { capacity: notAWholeNumber.typed },
        auth: signedInStaff
      })

      const { document } = await loadPageWithCookie({
        requestUrl: changeUrl,
        server: getServer(),
        auth: signedInStaff,
        cookie
      })

      expect(response.statusCode).toBe(303)
      expect(response.headers.location).toBe(`${changeUrl}#`)
      expect(getByRole(document, 'alert')).toHaveTextContent(
        notAWholeNumber.error
      )
      expect(
        getByLabelText(document, `Change the capacity of ${testEdp.name}`)
      ).toHaveValue(notAWholeNumber.typed)
    })

    it('says the capacity was not changed when the impact assessor fails', async () => {
      mswServer.use(
        http.put(
          capacityEndpoint,
          () => new HttpResponse(null, { status: 500 })
        )
      )

      const { response } = await submitForm({
        server: getServer(),
        url: changeUrl,
        payload: { capacity: raisedCapacity.typed },
        auth: signedInStaff
      })

      expect(response.headers.location).toBe(
        '/edp-capacity?notification=capacity-error'
      )
    })
  })
})
