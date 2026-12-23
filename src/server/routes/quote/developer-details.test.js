import { getAmendmentRows, getDeveloperDetails } from './developer-details.js'
import {
  agentApplicantTypeText,
  certificateCreatedAt,
  individualApplicantTypeText,
  quoteWithRequestToUseFixture,
  requestToUseAddressHtml,
  singleQuoteFixture
} from '#/test-utils/fixtures/quotes.js'

const { user, organisation, developerFullName, amendment } =
  quoteWithRequestToUseFixture
const creatorEmail = singleQuoteFixture[0].email.address
import { summaryListRowText } from '#/test-utils/summary-list-row-text.js'

describe('getDeveloperDetails', () => {
  it('lists who created the quote, who completed request to use and the developer they gave', () => {
    const { status, rows } = getDeveloperDetails(quoteWithRequestToUseFixture)

    expect(status).toBe('completed')
    expect(summaryListRowText(rows)).toEqual({
      'Quote originally created by': creatorEmail,
      'Completed by': `${user.firstName} ${user.lastName}`,
      'Email address': user.email,
      'Defra ID': user.defraId,
      'Requesting to use the levy as': agentApplicantTypeText,
      Organisation: organisation.name,
      'Organisation Defra ID': organisation.defraId,
      'Developer name': developerFullName,
      Address: requestToUseAddressHtml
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
      'Requesting to use the levy as': individualApplicantTypeText,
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
    ['not-recorded', certificateCreatedAt],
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
        'Quote originally created by': creatorEmail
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
      'Original NRL reference': amendment.originalNrlReference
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
