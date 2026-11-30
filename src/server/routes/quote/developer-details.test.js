import { getAmendmentRows, getDeveloperDetails } from './developer-details.js'
import {
  quoteWithRequestToUseFixture,
  singleQuoteFixture
} from '#/test-utils/fixtures/quotes.js'
import { summaryListRowText } from '#/test-utils/summary-list-row-text.js'

describe('getDeveloperDetails', () => {
  it('lists who created the quote, who completed request to use and the developer they gave', () => {
    const { status, rows } = getDeveloperDetails(quoteWithRequestToUseFixture)

    expect(status).toBe('completed')
    expect(summaryListRowText(rows)).toEqual({
      'Quote originally created by': 'developer@housebuilder.com',
      'Completed by': 'Sam Developer',
      'Email address': 'signed.in@housebuilder.com',
      'Defra ID': 'defra-user-1',
      'Requesting to use the levy as': 'Agent',
      Organisation: 'Housebuilder Ltd',
      'Organisation Defra ID': 'defra-org-1',
      'Developer name': 'Trevor Barker',
      Address: '2 Test Road<br>Floor 3<br>Leeds<br>West Yorkshire<br>LS1 1AA'
    })
  })

  it('shows an individual with no organisation and a short address', () => {
    const { rows } = getDeveloperDetails({
      ...quoteWithRequestToUseFixture,
      organisation: null,
      address: {
        addressLine1: '1 Test Street',
        addressLine2: '',
        townOrCity: 'Bristol',
        county: '',
        postcode: 'BS1 1AA'
      }
    })

    const text = summaryListRowText(rows)
    expect(text).toMatchObject({
      'Requesting to use the levy as': 'Individual',
      Address: '1 Test Street<br>Bristol<br>BS1 1AA'
    })
    expect(text).not.toHaveProperty('Organisation')
  })

  it('omits the name row when the Defra ID account has no name', () => {
    const { rows } = getDeveloperDetails({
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
    'reports %s with only the quote creator when no user completed request to use',
    (status, commitmentCertificateCreatedAt) => {
      const details = getDeveloperDetails({
        ...singleQuoteFixture[0],
        commitmentCertificateCreatedAt,
        user: null
      })

      expect(details.status).toBe(status)
      expect(summaryListRowText(details.rows)).toEqual({
        'Quote originally created by': 'developer@housebuilder.com'
      })
    }
  )
})

describe('getAmendmentRows', () => {
  it('lists the answers of an amendment to a permission committed to the levy', () => {
    expect(
      summaryListRowText(getAmendmentRows(quoteWithRequestToUseFixture))
    ).toEqual({
      'Amendment to an existing planning permission': 'Yes',
      'Original permission committed to the levy': 'Yes',
      'Original NRL reference': 'NRL-000042'
    })
  })

  it('shows only the amendment answer when the development is not an amendment', () => {
    const rows = getAmendmentRows({
      amendment: {
        isAmendment: false,
        isOriginalNrl: null,
        originalNrlReference: null
      }
    })

    expect(summaryListRowText(rows)).toEqual({
      'Amendment to an existing planning permission': 'No'
    })
  })

  it('has no rows before request to use is completed', () => {
    expect(getAmendmentRows({ amendment: null })).toEqual([])
  })
})
