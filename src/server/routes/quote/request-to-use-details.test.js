import { getRequestToUseDetails } from './request-to-use-details.js'
import {
  quoteWithRequestToUseFixture,
  singleQuoteFixture
} from '#/test-utils/fixtures/quotes.js'
import { summaryListRowText } from '#/test-utils/summary-list-row-text.js'

describe('getRequestToUseDetails', () => {
  it('lists who completed request to use and their answers', () => {
    const { status, rows } = getRequestToUseDetails(
      quoteWithRequestToUseFixture
    )

    expect(status).toBe('completed')
    expect(summaryListRowText(rows)).toEqual({
      'Completed by': 'Sam Developer',
      'Email address': 'signed.in@housebuilder.com',
      'Defra ID': 'defra-user-1',
      'Requesting to use the levy as': 'Agent',
      Organisation: 'Housebuilder Ltd',
      'Organisation Defra ID': 'defra-org-1',
      'Developer name': 'Trevor Barker',
      Address: '2 Test Road, Floor 3, Leeds, West Yorkshire, LS1 1AA',
      'Amendment to an existing planning permission': 'Yes',
      'Original permission committed to the levy': 'Yes',
      'Original NRL reference': 'NRL-000042'
    })
  })

  it('shows an individual with no organisation, a short address and no amendment', () => {
    const { rows } = getRequestToUseDetails({
      ...quoteWithRequestToUseFixture,
      organisation: null,
      address: {
        addressLine1: '1 Test Street',
        addressLine2: '',
        townOrCity: 'Bristol',
        county: '',
        postcode: 'BS1 1AA'
      },
      amendment: {
        isAmendment: false,
        isOriginalNrl: null,
        originalNrlReference: null
      }
    })

    expect(summaryListRowText(rows)).toMatchObject({
      'Requesting to use the levy as': 'Individual',
      Address: '1 Test Street, Bristol, BS1 1AA',
      'Amendment to an existing planning permission': 'No'
    })
    expect(Object.keys(summaryListRowText(rows))).not.toEqual(
      expect.arrayContaining([
        'Organisation',
        'Original permission committed to the levy',
        'Original NRL reference'
      ])
    )
  })

  it('omits the name row when the Defra ID account has no name', () => {
    const { rows } = getRequestToUseDetails({
      ...quoteWithRequestToUseFixture,
      user: {
        ...quoteWithRequestToUseFixture.user,
        firstName: null,
        lastName: null
      }
    })

    expect(summaryListRowText(rows)).not.toHaveProperty('Completed by')
  })

  it.each([
    ['not-recorded', '2026-01-02T14:30:00.000Z'],
    ['not-completed', null]
  ])(
    'reports %s with no rows when no user completed request to use',
    (status, commitmentCertificateCreatedAt) => {
      expect(
        getRequestToUseDetails({
          ...singleQuoteFixture[0],
          commitmentCertificateCreatedAt,
          user: null
        })
      ).toEqual({ status, rows: [] })
    }
  )
})
