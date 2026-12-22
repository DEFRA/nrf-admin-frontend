import { getByLabelText, getByRole, queryAllByRole } from '@testing-library/dom'
import { http, HttpResponse } from 'msw'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { edpRowText } from '#/test-utils/edp-row-text.js'
import { failBackend, failImpactAssessor } from '#/test-utils/msw-capture.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { loadPage, loadPageWithCookie } from '#/test-utils/load-page.js'
import { submitForm } from '#/test-utils/submit-form.js'
import { signedInStaff } from '#/test-utils/fixtures/base-prices.js'
import {
  edpsNotLoaded,
  heldUnits,
  notAWholeNumber,
  raisedCapacity,
  remainingNotLoaded,
  remainingUnits,
  secondEdp,
  secondEdpCapacityText,
  testEdp,
  testEdpCapacityText,
  unknownEdpId
} from '#/test-utils/fixtures/edps.js'
import {
  capacityHeldEndpoint,
  edpCapacityHandlers,
  edpsEndpoint,
  setCapacityEndpoint
} from '#/test-utils/stub-edp-capacity.js'
import { tableRowTexts } from '#/test-utils/table-row-texts.js'

const changeUrl = `/edp-capacity/${testEdp.id}/change`
const mswServer = setupMswServer()

describe('EDP capacity pages', () => {
  const getServer = setupTestServer()

  describe('list', () => {
    const loadList = (query = '') =>
      loadPage({
        requestUrl: `/edp-capacity${query}`,
        server: getServer(),
        auth: signedInStaff
      })

    it('lists the original and remaining capacity of each EDP', async () => {
      mswServer.use(
        ...edpCapacityHandlers({ [testEdp.id]: heldUnits, [secondEdp.id]: 20 })
      )

      const document = await loadList()

      expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
        'EDP capacity'
      )
      expect(tableRowTexts(document)).toEqual([
        'EDP Original capacity (housing units) Remaining capacity (housing units) Actions',
        edpRowText({
          edp: testEdp,
          original: testEdpCapacityText,
          remaining: remainingUnits
        }),
        edpRowText({
          edp: secondEdp,
          original: secondEdpCapacityText,
          remaining: 480
        })
      ])
    })

    it.each([
      ['no units are held', 0, testEdpCapacityText],
      ['1,200 units are held', 1200, '14,580'],
      ['15,100 units are held', heldUnits + 100, '680'],
      ['more units are held than the EDP has', testEdp.capacity + 100, '-100']
    ])('shows what remains when %s', async (_, held, remaining) => {
      mswServer.use(...edpCapacityHandlers({ [testEdp.id]: held }))

      const document = await loadList()

      expect(tableRowTexts(document)[1]).toBe(
        edpRowText({ edp: testEdp, original: testEdpCapacityText, remaining })
      )
    })

    it('shows the capacities as text that cannot be edited', async () => {
      mswServer.use(...edpCapacityHandlers())

      const document = await loadList()

      expect(tableRowTexts(document)[1]).toBe(
        edpRowText({
          edp: testEdp,
          original: testEdpCapacityText,
          remaining: testEdpCapacityText
        })
      )
      expect(queryAllByRole(document, 'textbox')).toEqual([])
      expect(queryAllByRole(document, 'spinbutton')).toEqual([])
    })

    it('links to the page that changes each capacity', async () => {
      mswServer.use(...edpCapacityHandlers())

      const document = await loadList()

      expect(
        getByRole(document, 'link', {
          name: new RegExp(`^Change\\s*the capacity of ${testEdp.name}$`)
        })
      ).toHaveAttribute('href', changeUrl)
    })

    it('still shows the original capacity when the units held could not be loaded', async () => {
      mswServer.use(...edpCapacityHandlers())
      mswServer.use(http.get(capacityHeldEndpoint(testEdp.id), failBackend))

      const document = await loadList()

      expect(getByRole(document, 'alert')).toHaveTextContent(remainingNotLoaded)
      expect(tableRowTexts(document).slice(1)).toEqual([
        edpRowText({
          edp: testEdp,
          original: testEdpCapacityText,
          remaining: 'Not available'
        }),
        edpRowText({
          edp: secondEdp,
          original: secondEdpCapacityText,
          remaining: secondEdpCapacityText
        })
      ])
    })

    it('sends a signed-out user to sign in', async () => {
      const response = await getServer().inject({
        method: 'GET',
        url: '/edp-capacity'
      })

      expect(response.statusCode).toBe(302)
      expect(response.headers.location).toBe('/sign-in?next=%2Fedp-capacity')
    })

    it('says when the EDPs could not be loaded', async () => {
      mswServer.use(http.get(edpsEndpoint(), failImpactAssessor))

      const document = await loadList()

      expect(getByRole(document, 'alert')).toHaveTextContent(edpsNotLoaded)
    })

    it.each([
      ['capacity-changed', 'Capacity changed.'],
      [
        'capacity-error',
        'The capacity was not changed. Check the logs for details.'
      ]
    ])('shows the %s banner', async (notification, text) => {
      mswServer.use(...edpCapacityHandlers())

      const document = await loadList(`?notification=${notification}`)

      expect(getByRole(document, 'alert')).toHaveTextContent(text)
    })
  })

  describe('change', () => {
    it('fills the form with the EDP capacity', async () => {
      mswServer.use(...edpCapacityHandlers())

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
      mswServer.use(...edpCapacityHandlers())

      const response = await getServer().inject({
        method: 'GET',
        url: `/edp-capacity/${unknownEdpId}/change`,
        auth: signedInStaff
      })

      expect(response.statusCode).toBe(404)
    })

    it('saves the capacity and says so', async () => {
      let sent
      mswServer.use(
        http.put(setCapacityEndpoint(testEdp.id), async ({ request }) => {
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
      mswServer.use(...edpCapacityHandlers())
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
        http.put(setCapacityEndpoint(testEdp.id), failImpactAssessor)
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
