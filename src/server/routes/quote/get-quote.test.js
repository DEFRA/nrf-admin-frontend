import { http, HttpResponse } from 'msw'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import {
  NE_OPERATIONS_EMAIL_TYPE,
  NE_OPERATIONS_RECIPIENT,
  committedQuoteFixture,
  quoteWithCertificateEmailFixture,
  quoteWithOperationsEmailFixture,
  singleQuoteFixture
} from '#/test-utils/fixtures/quotes.js'
import { statusCodes } from '#/server/common/constants/status-codes.js'
import { deleteBlockReasons } from '#/server/common/helpers/can-delete-quote.js'
import { config } from '#/config/config.js'
import { getQuote } from './get-quote.js'

const backendUrl = config.get('backend.apiUrl')
const quotesEndpoint = `${backendUrl}/quotes`

const mswServer = setupMswServer()

const stubQuotesResponse = (quotes) =>
  mswServer.use(http.get(quotesEndpoint, () => HttpResponse.json(quotes)))

describe('#getQuote', () => {
  it('should return the quote matching the reference', async () => {
    stubQuotesResponse(singleQuoteFixture)

    const result = await getQuote('NRL-000001')

    expect(result).toEqual({
      quote: {
        ...singleQuoteFixture[0],
        deleteBlockReason: null,
        edps: [
          {
            ...singleQuoteFixture[0].edps[0],
            levyHistory: [
              expect.objectContaining({
                journey: 'quote',
                calculatedAt: '2026-09-14T10:30:15.000Z',
                provisionalAmount: '999.00'
              })
            ]
          }
        ],
        hasLevyHistory: true,
        developerDetails: expect.objectContaining({
          rows: expect.any(Array)
        }),
        amendmentRows: [],
        emailNotifications: [
          {
            ...singleQuoteFixture[0].emailNotifications[0],
            recipient: singleQuoteFixture[0].email.address,
            statusTag: { text: 'Delivered', classes: 'govuk-tag--green' }
          }
        ]
      }
    })
  })

  it('should say the commitment certificate is why a quote the backend keeps cannot be deleted', async () => {
    stubQuotesResponse(committedQuoteFixture)

    const { quote } = await getQuote(committedQuoteFixture[0].reference)

    expect(quote).toMatchObject({
      deleteBlockReason: deleteBlockReasons.commitmentCertificate,
      deleteEligible: false
    })
  })

  it('should show the Natural England operations team as the recipient of their email', async () => {
    stubQuotesResponse([quoteWithOperationsEmailFixture])

    const { quote } = await getQuote(quoteWithOperationsEmailFixture.reference)

    expect(
      quote.emailNotifications.map(({ emailType, recipient }) => ({
        emailType,
        recipient
      }))
    ).toEqual([
      {
        emailType: singleQuoteFixture[0].emailNotifications[0].emailType,
        recipient: quoteWithOperationsEmailFixture.email.address
      },
      {
        emailType: NE_OPERATIONS_EMAIL_TYPE,
        recipient: NE_OPERATIONS_RECIPIENT
      }
    ])
  })

  it('should show the user who completed request to use as the recipient of the commitment certificate email', async () => {
    stubQuotesResponse([quoteWithCertificateEmailFixture])

    const { quote } = await getQuote(quoteWithCertificateEmailFixture.reference)

    expect(quote.emailNotifications.map(({ recipient }) => recipient)).toEqual([
      quoteWithCertificateEmailFixture.email.address,
      quoteWithCertificateEmailFixture.user.email
    ])
  })

  it('should show no recipient for a commitment certificate email when the quote has no request to use user', async () => {
    stubQuotesResponse([{ ...quoteWithCertificateEmailFixture, user: null }])

    const { quote } = await getQuote(quoteWithCertificateEmailFixture.reference)

    expect(quote.emailNotifications.at(-1).recipient).toBeUndefined()
  })

  it('should return a null quote when no quote matches the reference', async () => {
    stubQuotesResponse(singleQuoteFixture)

    const result = await getQuote('NRL-999999')

    expect(result).toEqual({ quote: null })
  })

  it('should return an error message when the backend call fails', async () => {
    mswServer.use(
      http.get(
        quotesEndpoint,
        () =>
          new HttpResponse(null, { status: statusCodes.internalServerError })
      )
    )

    const result = await getQuote('NRL-000001')

    expect(result).toEqual({
      errorMessage: 'An error occurred getting the quote'
    })
  })
})
