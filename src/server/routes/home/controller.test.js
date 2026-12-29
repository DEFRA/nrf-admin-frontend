import { getAllByRole, getByRole, queryByRole } from '@testing-library/dom'
import { http, HttpResponse } from 'msw'
import { vi } from 'vitest'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { loadPage, authenticatedRequest } from '#/test-utils/load-page.js'
import {
  columnHeadingTexts,
  firstRowCellTexts
} from '#/test-utils/table-cell-texts.js'
import {
  singleQuoteFixture,
  multipleQuotesFixture,
  ineligibleQuoteFixture,
  quoteCreatedLabel,
  quoteWithRequestToUseFixture,
  customerQuoteCompletedByApprovedUserFixture,
  quoteWithOnlyCustomerEmailsFixture,
  unitsHeading,
  certificateCreatedHeading,
  selectAllQuotesLabel,
  originalEmailLabel,
  certificateEmailLabel,
  quoteNotDeletableText,
  committedQuoteFixture,
  deleteBlockedByCommitmentCertificateText,
  bulkDeleteBlockedByCommitmentCertificateText,
  quoteDeleteCommittedUrl,
  quotesDeleteCommittedUrl,
  quotesDeleteBlockedUrl,
  requestToUseCertificateCreatedText,
  agentApplicantTypeText,
  individualApplicantTypeText,
  housingUnitsInThousands,
  housingUnitsInThousandsText
} from '#/test-utils/fixtures/quotes.js'
import { statusCodes } from '#/server/common/constants/status-codes.js'
import { config } from '#/config/config.js'

// Run as production with an approved address list so the ineligible fixture
// (created with an external address) is genuinely refused
vi.mock('#/config/config.js', async (importOriginal) => {
  const { config } = await importOriginal()
  const { productionDeleteEligibilityConfig } =
    await import('#/test-utils/production-delete-eligibility.js')
  return productionDeleteEligibilityConfig(config)
})

const backendUrl = config.get('backend.apiUrl')
const quotesEndpoint = `${backendUrl}/quotes`

const mswServer = setupMswServer()

const stubQuotesResponse = (quotes) =>
  mswServer.use(http.get(quotesEndpoint, () => HttpResponse.json(quotes)))

const problemBannerTitle = 'There is a problem'
const unsorted = 'none'
const userTypeHeading = 'User type'

describe('Home page', () => {
  const getServer = setupTestServer()

  const loadHomePage = () =>
    loadPage({
      requestUrl: '/',
      server: getServer(),
      auth: authenticatedRequest
    })

  const loadHomePageWithQuotes = async (quotes) => {
    stubQuotesResponse(quotes)
    return loadHomePage()
  }

  const loadHomeTable = async (quotes) =>
    getByRole(await loadHomePageWithQuotes(quotes), 'table')

  it('renders the page title and heading', async () => {
    const document = await loadHomePageWithQuotes([])

    expect(document.title).toContain('Quotes')
    expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
      'Quotes'
    )
  })

  it('renders empty state message when no quotes', async () => {
    const document = await loadHomePageWithQuotes([])

    expect(document.body).toHaveTextContent('No quotes have been added yet')
    expect(queryByRole(document, 'table')).not.toBeInTheDocument()
  })

  it('renders a table row for each quote', async () => {
    const table = await loadHomeTable(multipleQuotesFixture)

    const rows = table.querySelectorAll('tbody tr')
    expect(rows).toHaveLength(2)
  })

  it('renders key quote fields in each row', async () => {
    const table = await loadHomeTable(singleQuoteFixture)

    expect(table).toHaveTextContent('NRL-000001')
    expect(table).toHaveTextContent('developer@housebuilder.com')
  })

  it('lists the columns in order, each sortable, with Quote created marked as sorted newest first', async () => {
    const table = await loadHomeTable(ineligibleQuoteFixture)

    expect(table).toHaveAttribute('data-module', 'moj-sortable-table')
    const sortStates = getAllByRole(table, 'columnheader').map((heading) =>
      heading.getAttribute('aria-sort')
    )
    expect(
      columnHeadingTexts(table).map((text, index) => [text, sortStates[index]])
    ).toEqual([
      [quoteCreatedLabel, 'descending'],
      [certificateCreatedHeading, unsorted],
      ['Reference', unsorted],
      [unitsHeading, unsorted],
      ['Amendment', unsorted],
      ['Organisation', unsorted],
      [userTypeHeading, unsorted],
      [originalEmailLabel, unsorted],
      [certificateEmailLabel, unsorted]
    ])
  })

  it('shows the certificate date, both emails and request to use answers once a certificate is created', async () => {
    const { email, user, organisation, commitmentCertificateCreatedAt } =
      quoteWithRequestToUseFixture
    const table = await loadHomeTable([quoteWithRequestToUseFixture])

    expect(firstRowCellTexts(table)).toMatchObject({
      [certificateCreatedHeading]: requestToUseCertificateCreatedText,
      [originalEmailLabel]: email.address,
      [certificateEmailLabel]: user.email,
      Amendment: 'Yes',
      Organisation: organisation.name,
      [userTypeHeading]: agentApplicantTypeText
    })
    expect(
      getByRole(table, 'cell', { name: requestToUseCertificateCreatedText })
    ).toHaveAttribute('data-sort-value', commitmentCertificateCreatedAt)
  })

  it('shows the original email and leaves the request to use columns blank before a certificate is created', async () => {
    const [quote] = singleQuoteFixture
    const table = await loadHomeTable(singleQuoteFixture)

    expect(firstRowCellTexts(table)).toMatchObject({
      [certificateCreatedHeading]: '',
      [originalEmailLabel]: quote.email.address,
      [certificateEmailLabel]: '',
      Amendment: '',
      Organisation: '',
      [userTypeHeading]: ''
    })
  })

  it('shows an individual with no organisation', async () => {
    const table = await loadHomeTable([
      { ...quoteWithRequestToUseFixture, organisation: null }
    ])

    expect(firstRowCellTexts(table)).toMatchObject({
      Organisation: '',
      [userTypeHeading]: individualApplicantTypeText
    })
  })

  it('formats dates with date and time, able to wrap only before the time', async () => {
    const table = await loadHomeTable(singleQuoteFixture)

    expect(firstRowCellTexts(table)[quoteCreatedLabel]).toBe(
      '23\u00a0Mar\u00a02026 at\u00a000:00'
    )
  })

  it('shows housing units of a thousand or more with a comma between the thousands', async () => {
    const [quote] = singleQuoteFixture
    const table = await loadHomeTable([
      { ...quote, housingUnits: housingUnitsInThousands }
    ])

    expect(
      getByRole(table, 'cell', { name: housingUnitsInThousandsText })
    ).toHaveAttribute('data-sort-value', String(housingUnitsInThousands))
  })

  it('leaves the housing units cell blank for a quote with no housing', async () => {
    const [quote] = singleQuoteFixture
    const table = await loadHomeTable([{ ...quote, housingUnits: null }])

    expect(firstRowCellTexts(table)[unitsHeading]).toBe('')
  })

  it('renders error message when backend call fails', async () => {
    mswServer.use(
      http.get(
        quotesEndpoint,
        () =>
          new HttpResponse(null, { status: statusCodes.internalServerError })
      )
    )

    const document = await loadHomePage()

    expect(document.body).toHaveTextContent(problemBannerTitle)
    expect(queryByRole(document, 'table')).not.toBeInTheDocument()
  })

  it('links each quote reference to its quote page', async () => {
    const table = await loadHomeTable(multipleQuotesFixture)

    const quoteLink = table.querySelector('a[href="/quote/NRL-000001"]')
    expect(quoteLink).toBeInTheDocument()
    expect(quoteLink).toHaveTextContent('NRL-000001')
  })

  it.each([
    {
      description: 'a success banner after a quote is deleted',
      url: '/?notification=quote-deleted&reference=NRL-000001',
      expectedText: ['Success', 'Quote NRL-000001 was deleted.']
    },
    {
      description: 'an error banner when a quote delete fails',
      url: '/?notification=quote-delete-error',
      expectedText: [problemBannerTitle, 'Failed to delete the quote']
    },
    {
      description:
        'a banner explaining when a quote is not eligible for deletion',
      url: '/?notification=quote-delete-not-eligible',
      expectedText: [quoteNotDeletableText]
    },
    {
      description:
        'a banner giving the commitment certificate as the reason a quote cannot be deleted',
      url: quoteDeleteCommittedUrl,
      expectedText: [deleteBlockedByCommitmentCertificateText]
    },
    {
      description: 'a success banner after quotes are bulk deleted',
      url: '/?notification=quotes-deleted&deletedCount=2',
      expectedText: ['Success', '2 quotes were deleted.']
    },
    {
      description:
        'a partial failure banner when only some quotes were deleted',
      url: '/?notification=quotes-delete-partial&deletedCount=1&totalCount=2',
      expectedText: [problemBannerTitle, '1 of 2 selected quotes were deleted']
    },
    {
      description: 'a failure banner when no quotes could be deleted',
      url: '/?notification=quotes-delete-failed',
      expectedText: [problemBannerTitle, 'No quotes were deleted']
    },
    {
      description: 'a banner when no bulk-deleted quote was eligible',
      url: '/?notification=quotes-delete-not-eligible',
      expectedText: [
        'No quotes were deleted because neither their original emails nor their certificate emails are approved internal addresses.'
      ]
    },
    {
      description:
        'a banner giving commitment certificates as the reason no bulk-deleted quote was deleted',
      url: quotesDeleteCommittedUrl,
      expectedText: [bulkDeleteBlockedByCommitmentCertificateText]
    },
    {
      description:
        'a banner naming neither rule when commitment certificates and email addresses each stopped a bulk delete',
      url: quotesDeleteBlockedUrl,
      expectedText: [
        'No quotes were deleted because none of the selected quotes can be deleted.'
      ]
    },
    {
      description: 'a banner prompting a selection when no quote was ticked',
      url: '/?notification=quotes-bulk-none-selected',
      expectedText: ['Select at least one quote to delete.']
    }
  ])('announces $description', async ({ url, expectedText }) => {
    stubQuotesResponse(singleQuoteFixture)

    const document = await loadPage({
      requestUrl: url,
      server: getServer(),
      auth: authenticatedRequest
    })

    const banner = getByRole(document, 'alert')
    for (const text of expectedText) {
      expect(banner).toHaveTextContent(text)
    }
  })

  it('rejects query parameters that do not match the expected types', async () => {
    const response = await getServer().inject({
      method: 'GET',
      url: '/?notification=quotes-deleted&deletedCount=not-a-number',
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(400)
  })

  it('rejects a notification the app never issues', async () => {
    const response = await getServer().inject({
      method: 'GET',
      url: '/?notification=something-else',
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(400)
  })

  it('renders a checkbox for each eligible quote and a select-all checkbox', async () => {
    const table = await loadHomeTable([
      ineligibleQuoteFixture[0],
      singleQuoteFixture[0]
    ])

    const selectAll = table.querySelector('#select-all-quotes')
    expect(selectAll).not.toBeNull()
    expect(
      getByRole(table, 'checkbox', { name: selectAllQuotesLabel })
    ).toBeInTheDocument()

    const checkboxes = table.querySelectorAll('input[name="references"]')
    expect(checkboxes).toHaveLength(1)
    expect(checkboxes[0].getAttribute('value')).toBe(
      singleQuoteFixture[0].reference
    )
    expect(
      getByRole(table, 'checkbox', {
        name: `Select quote ${singleQuoteFixture[0].reference}`
      })
    ).toBeInTheDocument()
  })

  it('renders no checkbox for a committed quote the backend keeps', async () => {
    const [committedQuote] = committedQuoteFixture
    const table = await loadHomeTable([
      ...singleQuoteFixture,
      ...committedQuoteFixture
    ])

    expect(
      queryByRole(table, 'checkbox', {
        name: `Select quote ${committedQuote.reference}`
      })
    ).not.toBeInTheDocument()
    expect(
      getByRole(table, 'checkbox', {
        name: `Select quote ${singleQuoteFixture[0].reference}`
      })
    ).toBeInTheDocument()
  })

  it.each([
    { approved: 'original', quote: quoteWithRequestToUseFixture },
    {
      approved: 'certificate',
      quote: customerQuoteCompletedByApprovedUserFixture
    }
  ])(
    'offers to delete a quote when only its $approved email is approved',
    async ({ quote }) => {
      const table = await loadHomeTable([quote])

      expect(
        getByRole(table, 'checkbox', {
          name: `Select quote ${quote.reference}`
        })
      ).toBeInTheDocument()
    }
  )

  it('does not offer to delete a quote when neither email is approved', async () => {
    const table = await loadHomeTable([quoteWithOnlyCustomerEmailsFixture])

    expect(queryByRole(table, 'checkbox')).not.toBeInTheDocument()
  })

  it('puts the table in a named scrollable pane that takes keyboard focus', async () => {
    const document = await loadHomePageWithQuotes(singleQuoteFixture)

    const pane = getByRole(document, 'region', { name: 'Quotes' })
    expect(pane).toHaveAttribute('tabindex', '0')
    expect(getByRole(pane, 'table')).toBeInTheDocument()
  })

  it('wraps the table in a bulk delete form when any quote is eligible', async () => {
    const document = await loadHomePageWithQuotes(singleQuoteFixture)

    const form = document.querySelector('form[action="/quotes/delete"]')
    expect(form).not.toBeNull()
    expect(form.getAttribute('method')).toBe('get')
    expect(
      getByRole(document, 'button', { name: 'Delete selected' })
    ).toBeInTheDocument()
  })

  it('renders no checkboxes or bulk delete form when no quote is eligible', async () => {
    const document = await loadHomePageWithQuotes(ineligibleQuoteFixture)

    expect(document.querySelector('#select-all-quotes')).toBeNull()
    expect(document.querySelectorAll('input[name="references"]')).toHaveLength(
      0
    )
    expect(document.querySelector('form[action="/quotes/delete"]')).toBeNull()
    expect(
      queryByRole(document, 'button', { name: 'Delete selected' })
    ).not.toBeInTheDocument()
  })
})
