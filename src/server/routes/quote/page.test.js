import {
  getAllByRole,
  getByRole,
  queryByRole,
  queryByText,
  within
} from '@testing-library/dom'
import { http, HttpResponse } from 'msw'
import { vi } from 'vitest'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { loadPage, authenticatedRequest } from '#/test-utils/load-page.js'
import { summaryListValue } from '#/test-utils/summary-list-value.js'
import {
  agentApplicantTypeText,
  certificateCreatedAt,
  commitmentCertificateEmailNotification,
  commitmentCertificateEmailTypeText,
  fullPlanningPermissionText,
  quoteResultsEmailTypeText,
  singleQuoteFixture,
  multipleQuotesFixture,
  quoteWithLevyHistoryFixture,
  housingUnitsInThousands,
  housingUnitsInThousandsText,
  NE_OPERATIONS_EMAIL_TYPE,
  NE_OPERATIONS_RECIPIENT,
  quoteWithOperationsEmailFixture,
  quoteWithRequestToUseFixture,
  quoteWithCertificateEmailFixture,
  requestToUseAddressHtml,
  ineligibleQuoteFixture,
  quoteCreatedLabel,
  quoteNotDeletableText,
  committedQuoteFixture,
  deleteBlockedByCommitmentCertificateText,
  LPA_BROADLAND,
  LPA_NORTH_NORFOLK,
  LPA_WITH_MARKUP,
  quoteWithTwoLpasFixture,
  quoteWithoutLpasFixture,
  largeNitrogenTotalText,
  quoteWithLargeImpactFixture,
  PENDING_EDP_NAME,
  pendingImpactEdp,
  quoteWithTwoEdpsFixture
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
const emailsSentTabName = 'Emails sent'
const deleteQuoteButtonName = 'Delete quote'
const nitrogenTotalLabel = 'Nitrogen total (kg per year)'
const impactNotReceivedText = 'The impact assessment has not been received yet.'

// The text shown under an EDP's heading in the EDPs tab, up to the next EDP's
const edpSectionText = (document, edpName) => {
  const heading = within(document.getElementById('edps')).getByRole('heading', {
    level: 2,
    name: edpName
  })
  const texts = []
  for (
    let element = heading.nextElementSibling;
    element && element.tagName !== 'H2';
    element = element.nextElementSibling
  ) {
    texts.push(element.textContent)
  }
  return texts.join(' ').replaceAll(/\s+/g, ' ')
}

const mswServer = setupMswServer()

const stubQuotesResponse = (quotes) =>
  mswServer.use(http.get(quotesEndpoint, () => HttpResponse.json(quotes)))

describe('Quote page', () => {
  const getServer = setupTestServer()

  const loadQuotePage = (reference = 'NRL-000001') =>
    loadPage({
      requestUrl: `/quote/${reference}`,
      server: getServer(),
      auth: authenticatedRequest
    })

  const loadQuotePageWithQuotes = async (quotes, reference) => {
    stubQuotesResponse(quotes)
    return loadQuotePage(reference)
  }

  it('renders the page title and heading', async () => {
    const document = await loadQuotePageWithQuotes(singleQuoteFixture)

    expect(document.title).toContain('Quote NRL-000001')
    expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
      'Quote NRL-000001'
    )
  })

  it('shows when the commitment certificate was created', async () => {
    const document = await loadQuotePageWithQuotes([
      {
        ...singleQuoteFixture[0],
        commitmentCertificateCreatedAt: certificateCreatedAt
      }
    ])

    expect(document.body).toHaveTextContent('Commitment certificate')
    expect(document.body).toHaveTextContent('(created 2 Jan 2026 at 14:30)')
  })

  it('shows Not created when no commitment certificate has been created', async () => {
    const document = await loadQuotePageWithQuotes([
      { ...singleQuoteFixture[0], commitmentCertificateCreatedAt: null }
    ])

    expect(document.body).toHaveTextContent(
      'Commitment certificate Not created'
    )
  })

  it('links to the public commitment certificate once one has been created', async () => {
    const document = await loadQuotePageWithQuotes([
      {
        ...singleQuoteFixture[0],
        commitmentCertificateCreatedAt: certificateCreatedAt
      }
    ])

    expect(
      getByRole(document, 'link', { name: /commitment certificate/ })
    ).toHaveAttribute(
      'href',
      'http://localhost:3000/request-to-use/commitment-certificate/NRL-000001'
    )
  })

  it('has no commitment certificate link before one has been created', async () => {
    const document = await loadQuotePageWithQuotes([
      { ...singleQuoteFixture[0], commitmentCertificateCreatedAt: null }
    ])

    expect(
      queryByRole(document, 'link', { name: /commitment certificate/ })
    ).toBeNull()
  })

  it('renders a back link to the quotes list', async () => {
    const document = await loadQuotePageWithQuotes(singleQuoteFixture)

    expect(
      getByRole(document, 'link', { name: 'Back to quotes' })
    ).toHaveAttribute('href', '/')
  })

  it('shows the quote created date, planning type and commitment certificate in the details and dates tab', async () => {
    const document = await loadQuotePageWithQuotes(singleQuoteFixture)

    const panel = within(document.getElementById('details-and-dates'))
    expect(panel.getByText(quoteCreatedLabel)).toBeInTheDocument()
    expect(document.body).toHaveTextContent('23 Mar 2026 at 00:00')
    expect(panel.getByText(fullPlanningPermissionText)).toBeInTheDocument()
    expect(document.body).toHaveTextContent('Commitment certificate')
    expect(queryByText(document, 'Date submitted')).not.toBeInTheDocument()
  })

  it('shows how a drawn boundary was entered in the details and dates tab', async () => {
    const document = await loadQuotePageWithQuotes(singleQuoteFixture)

    expect(
      within(document.getElementById('details-and-dates')).getByText(
        'Boundary type'
      )
    ).toBeInTheDocument()
    expect(document.getElementById('details-and-dates')).toHaveTextContent(
      'Boundary type draw'
    )
  })

  describe('local planning authorities', () => {
    const lpasValue = (document) =>
      summaryListValue(
        document.getElementById('details-and-dates'),
        'Local planning authorities'
      )

    it.each([
      {
        case: 'the one LPA',
        quote: singleQuoteFixture[0],
        shown: [LPA_BROADLAND]
      },
      {
        case: 'each LPA on its own line',
        quote: quoteWithTwoLpasFixture,
        shown: [LPA_BROADLAND, LPA_NORTH_NORFOLK]
      }
    ])(
      'lists $case the boundary overlaps in the details and dates tab',
      async ({ quote, shown }) => {
        const document = await loadQuotePageWithQuotes([quote])

        const items = getAllByRole(lpasValue(document), 'listitem')
        expect(items.map((item) => item.textContent.trim())).toEqual(shown)
      }
    )

    it.each([
      { case: 'none were recorded', quote: quoteWithoutLpasFixture },
      {
        case: 'the backend does not send them',
        quote: { ...singleQuoteFixture[0], lpaNames: undefined }
      }
    ])('says Not recorded when $case', async ({ quote }) => {
      const document = await loadQuotePageWithQuotes([quote])

      expect(lpasValue(document)).toHaveTextContent('Not recorded')
      expect(queryByRole(lpasValue(document), 'list')).not.toBeInTheDocument()
    })

    it('shows an LPA name as text, not markup', async () => {
      const document = await loadQuotePageWithQuotes([
        { ...singleQuoteFixture[0], lpaNames: [LPA_WITH_MARKUP] }
      ])

      expect(
        getByRole(lpasValue(document), 'listitem').textContent.trim()
      ).toBe(LPA_WITH_MARKUP)
    })
  })

  it('shows the file name beside an uploaded boundary', async () => {
    const document = await loadQuotePageWithQuotes(
      multipleQuotesFixture,
      'NRL-000002'
    )

    expect(document.getElementById('details-and-dates')).toHaveTextContent(
      'Boundary type upload (boundary.shp)'
    )
  })

  it('does not summarise the levy totals above the history table', async () => {
    const document = await loadQuotePageWithQuotes(singleQuoteFixture)

    expect(
      queryByText(document, 'Total rounded levy amount')
    ).not.toBeInTheDocument()
    expect(
      queryByText(document, 'Total inflation adjusted levy amount')
    ).not.toBeInTheDocument()
  })

  it('shows whole pound levy amounts without the pence', async () => {
    const document = await loadQuotePageWithQuotes(singleQuoteFixture)

    const table = getByRole(document, 'table', {
      name: 'Levy calculation history'
    })

    expect(table).toHaveTextContent('£999')
    expect(document.body).not.toHaveTextContent('£999.00')
  })

  it('renders the levy calculation history in the levy tab', async () => {
    const document = await loadQuotePageWithQuotes(singleQuoteFixture)

    expect(
      within(document.getElementById('quote')).getByRole('table', {
        name: 'Levy calculation history'
      })
    ).toBeInTheDocument()
  })

  it('says when no levy calculations have been recorded', async () => {
    const document = await loadQuotePageWithQuotes([
      { ...singleQuoteFixture[0], edps: [] }
    ])

    expect(
      within(document.getElementById('quote')).getByText(
        'No levy calculations have been recorded for this quote.'
      )
    ).toBeInTheDocument()
  })

  describe('tabs', () => {
    it('offers the details and dates, levy, developer, emails sent and EDPs tabs, with details and dates first', async () => {
      const document = await loadQuotePageWithQuotes(singleQuoteFixture)

      const tabNames = [
        'Details & dates',
        'Levy',
        'Developer',
        emailsSentTabName,
        'EDPs'
      ]
      const tabs = tabNames.map((name) => getByRole(document, 'link', { name }))
      const tabLinks = getAllByRole(document, 'link').filter((link) =>
        tabs.includes(link)
      )
      expect(tabLinks).toEqual(tabs)
      expect(tabs[0]).toHaveAttribute('href', '#details-and-dates')
    })

    it('lists the emails in a table in the emails sent tab', async () => {
      const document = await loadQuotePageWithQuotes(singleQuoteFixture)

      const table = within(document.getElementById('emails-sent')).getByRole(
        'table',
        { name: emailsSentTabName }
      )
      expect(
        within(table).getByRole('columnheader', { name: 'Email type' })
      ).toBeInTheDocument()
      expect(table).toHaveTextContent(quoteResultsEmailTypeText)
      expect(table).toHaveTextContent('Delivered')
    })

    it('shows who each email was sent to, the developer or the Natural England operations team', async () => {
      const document = await loadQuotePageWithQuotes([
        quoteWithOperationsEmailFixture
      ])

      const table = within(document.getElementById('emails-sent')).getByRole(
        'table',
        { name: emailsSentTabName }
      )
      const [, developerRow, operationsRow] = within(table).getAllByRole('row')
      expect(developerRow).toHaveTextContent(
        quoteWithOperationsEmailFixture.email.address
      )
      expect(operationsRow).toHaveTextContent(NE_OPERATIONS_RECIPIENT)
      expect(operationsRow).toHaveTextContent(NE_OPERATIONS_EMAIL_TYPE)
      expect(operationsRow).toHaveTextContent('Temporary failure')
      expect(operationsRow).not.toHaveTextContent(
        quoteWithOperationsEmailFixture.email.address
      )
    })

    it('labels each email with what it was, so a commitment certificate email is recognisable', async () => {
      const document = await loadQuotePageWithQuotes([
        quoteWithCertificateEmailFixture
      ])

      const table = within(document.getElementById('emails-sent')).getByRole(
        'table',
        { name: emailsSentTabName }
      )
      expect(
        within(table).getAllByRole('row', {
          name: new RegExp(quoteResultsEmailTypeText)
        })
      ).toHaveLength(1)
      const certificateRow = within(table).getByRole('row', {
        name: new RegExp(commitmentCertificateEmailTypeText)
      })
      // Sent to the user who completed request to use, not the quote's address
      expect(certificateRow).toHaveTextContent(
        quoteWithCertificateEmailFixture.user.email
      )
      expect(certificateRow).not.toHaveTextContent(
        quoteWithCertificateEmailFixture.email.address
      )
      // The status and the retry count, read from the notification record
      expect(
        within(certificateRow).getByText('Permanent failure')
      ).toBeInTheDocument()
      expect(
        within(certificateRow).getByRole('cell', {
          name: String(commitmentCertificateEmailNotification.sendRetryCount)
        })
      ).toBeInTheDocument()
      // The stored type is no longer what the page shows
      expect(table).not.toHaveTextContent(
        commitmentCertificateEmailNotification.emailType
      )
    })

    it('lists each EDP and its catchments in the EDPs tab, with no EDP start date', async () => {
      const document = await loadQuotePageWithQuotes(singleQuoteFixture)

      const panel = within(document.getElementById('edps'))
      expect(
        panel.getByRole('heading', { name: 'Norfolk Fens East' })
      ).toBeInTheDocument()
      expect(panel.getByText('Broads SAC — 67.4% overlap')).toBeInTheDocument()
      expect(
        panel.getByText('River Wensum SAC — 32.6% overlap')
      ).toBeInTheDocument()
      expect(panel.queryByText(/EDP start date/)).not.toBeInTheDocument()
    })

    it('shows the nitrogen and phosphorus totals of each EDP in the EDPs tab, with thousands separators', async () => {
      const document = await loadQuotePageWithQuotes([
        quoteWithLargeImpactFixture
      ])
      const [{ impact }] = quoteWithLargeImpactFixture.edps

      const panel = document.getElementById('edps')
      expect(panel).toHaveTextContent(
        `Nitrogen total (kg per year) ${largeNitrogenTotalText}`
      )
      expect(panel).toHaveTextContent(
        `Phosphorus total (kg per year) ${impact.phosphorusTotal.amount}`
      )
    })

    it('says the impact assessment has not been received for an EDP with no impact yet', async () => {
      const [quote] = singleQuoteFixture
      const document = await loadQuotePageWithQuotes([
        { ...quote, edps: [pendingImpactEdp] }
      ])

      const panel = within(document.getElementById('edps'))
      expect(panel.getByText(impactNotReceivedText)).toBeInTheDocument()
      expect(panel.queryByText(nitrogenTotalLabel)).not.toBeInTheDocument()
    })

    it('shows each EDP its own totals, or that its assessment has not been received', async () => {
      const document = await loadQuotePageWithQuotes([quoteWithTwoEdpsFixture])
      const [assessedEdp] = quoteWithTwoEdpsFixture.edps

      const assessed = edpSectionText(document, assessedEdp.edpName)
      expect(assessed).toContain(
        `${nitrogenTotalLabel} ${largeNitrogenTotalText}`
      )
      expect(assessed).not.toContain(impactNotReceivedText)

      const pending = edpSectionText(document, PENDING_EDP_NAME)
      expect(pending).toContain(impactNotReceivedText)
      expect(pending).not.toContain(nitrogenTotalLabel)
      expect(pending).not.toContain('Catchments')
    })

    it.each([
      { nutrient: 'nitrogen', label: nitrogenTotalLabel },
      { nutrient: 'phosphorus', label: 'Phosphorus total (kg per year)' }
    ])('shows a $nutrient total of 0', async ({ nutrient, label }) => {
      const [quote] = singleQuoteFixture
      const [edp] = quote.edps
      const totalKey = `${nutrient}Total`
      const document = await loadQuotePageWithQuotes([
        {
          ...quote,
          edps: [
            {
              ...edp,
              impact: {
                ...edp.impact,
                [totalKey]: { ...edp.impact[totalKey], amount: 0 }
              }
            }
          ]
        }
      ])

      const panel = document.getElementById('edps')
      expect(panel).toHaveTextContent(`${label} 0`)
      expect(panel).not.toHaveTextContent(impactNotReceivedText)
    })

    it('says the impact assessment has not been received for an empty impact', async () => {
      const [quote] = singleQuoteFixture
      const document = await loadQuotePageWithQuotes([
        { ...quote, edps: [{ ...quote.edps[0], impact: {} }] }
      ])

      const panel = document.getElementById('edps')
      expect(panel).toHaveTextContent(impactNotReceivedText)
      expect(panel).not.toHaveTextContent('NaN')
    })

    it('keeps the levy history out of the EDPs tab', async () => {
      const document = await loadQuotePageWithQuotes(singleQuoteFixture)

      expect(
        within(document.getElementById('edps')).queryByRole('table')
      ).not.toBeInTheDocument()
    })
  })

  it('shows the amendment answers in the details and dates tab', async () => {
    const document = await loadQuotePageWithQuotes([
      quoteWithRequestToUseFixture
    ])

    const panel = document.getElementById('details-and-dates')
    expect(panel).toHaveTextContent(
      'Amendment to an existing planning permission Yes'
    )
    expect(panel).toHaveTextContent(
      'Original permission committed to the levy Yes'
    )
    expect(panel).toHaveTextContent(
      `Original NRL reference ${quoteWithRequestToUseFixture.amendment.originalNrlReference}`
    )
  })

  describe('developer tab', () => {
    const loadDeveloperDetailsPanel = async (quote) => {
      const document = await loadQuotePageWithQuotes([quote])
      return document.getElementById('developer')
    }

    it('has a heading for screen readers', async () => {
      const panel = await loadDeveloperDetailsPanel(
        quoteWithRequestToUseFixture
      )

      expect(
        within(panel).getByRole('heading', {
          level: 2,
          name: 'Developer'
        })
      ).toHaveClass('govuk-visually-hidden')
    })

    it('shows who created the quote, who completed request to use and the developer they gave', async () => {
      const panel = await loadDeveloperDetailsPanel(
        quoteWithRequestToUseFixture
      )

      const { user, organisation, developerFullName } =
        quoteWithRequestToUseFixture
      expect(panel).toHaveTextContent(
        `Quote originally created by ${quoteWithRequestToUseFixture.email.address}`
      )
      expect(panel).toHaveTextContent(
        `Completed by ${user.firstName} ${user.lastName}`
      )
      expect(panel).toHaveTextContent(`Email address ${user.email}`)
      expect(panel).toHaveTextContent(`Defra ID ${user.defraId}`)
      expect(panel).toHaveTextContent(
        `Requesting to use the levy as ${agentApplicantTypeText}`
      )
      expect(panel).toHaveTextContent(`Organisation ${organisation.name}`)
      expect(panel).toHaveTextContent(
        `Organisation Defra ID ${organisation.defraId}`
      )
      expect(panel).toHaveTextContent(`Developer name ${developerFullName}`)
      expect(
        within(panel).getByText('Address', { selector: 'dt' })
          .nextElementSibling
      ).toContainHTML(requestToUseAddressHtml)
      expect(panel).not.toHaveTextContent('Amendment')
    })

    it('says the details were not recorded when the certificate predates them', async () => {
      const panel = await loadDeveloperDetailsPanel({
        ...singleQuoteFixture[0],
        commitmentCertificateCreatedAt: certificateCreatedAt,
        user: null
      })

      expect(panel).toHaveTextContent(
        `Quote originally created by ${singleQuoteFixture[0].email.address}`
      )
      expect(panel).toHaveTextContent(
        'Not recorded. The commitment certificate was created before request to use details were saved.'
      )
    })

    it('says when request to use has not been completed', async () => {
      const panel = await loadDeveloperDetailsPanel({
        ...singleQuoteFixture[0],
        commitmentCertificateCreatedAt: null,
        user: null
      })

      expect(panel).toHaveTextContent(
        'Request to use has not been completed for this quote.'
      )
    })
  })

  describe('levy calculation history', () => {
    const loadHistoryRows = async (quote) => {
      const document = await loadQuotePageWithQuotes([quote])
      const table = getByRole(document, 'table', {
        name: 'Levy calculation history'
      })
      return { table, rows: getAllByRole(table, 'row').slice(1) }
    }

    it('shows every data point of each calculation in a single table', async () => {
      const { table } = await loadHistoryRows(quoteWithLevyHistoryFixture)

      for (const heading of [
        'Calculated',
        'Journey',
        'Units',
        'Original base charge per unit',
        'Base charge per unit',
        'Original base amount',
        'Provisional amount',
        'Inflation adjusted amount',
        'Model version'
      ]) {
        expect(
          getByRole(table, 'columnheader', { name: heading })
        ).toBeInTheDocument()
      }
    })

    it('lists the most recent calculation first', async () => {
      const { rows } = await loadHistoryRows(quoteWithLevyHistoryFixture)

      expect(rows).toHaveLength(2)
      expect(rows[0]).toHaveTextContent('17 Nov 2026 at 12:00')
      expect(rows[0]).toHaveTextContent('Request to use journey')
      expect(rows[0]).toHaveTextContent('£3,000.00')
      expect(rows[0]).toHaveTextContent('£2,500.00')
      expect(rows[0]).toHaveTextContent('£25,000')
      expect(rows[0]).toHaveTextContent('£30,000')
      expect(rows[0]).toHaveTextContent('£31,000')
      expect(rows[1]).toHaveTextContent('14 Sep 2026 at 10:30')
      expect(rows[1]).toHaveTextContent('Quote journey')
      expect(rows[1]).toHaveTextContent('£2,675.00')
    })

    it('shows the model version of each calculation', async () => {
      const { rows } = await loadHistoryRows(quoteWithLevyHistoryFixture)

      expect(rows[0]).toHaveTextContent(/2$/)
      expect(rows[1]).toHaveTextContent(/1$/)
    })

    it('shows a single row for a first calculation', async () => {
      const { rows } = await loadHistoryRows(singleQuoteFixture[0])

      expect(rows).toHaveLength(1)
    })

    it('shows units of a thousand or more with a comma between the thousands', async () => {
      const [edp] = quoteWithLevyHistoryFixture.edps
      const { rows } = await loadHistoryRows({
        ...quoteWithLevyHistoryFixture,
        edps: [
          {
            ...edp,
            levyGbp: { ...edp.levyGbp, units: housingUnitsInThousands }
          }
        ]
      })

      expect(
        getByRole(rows[0], 'cell', { name: housingUnitsInThousandsText })
      ).toBeInTheDocument()
    })
  })

  it('renders a delete button for a quote eligible for deletion', async () => {
    const document = await loadQuotePageWithQuotes(singleQuoteFixture)

    expect(
      getByRole(document, 'button', { name: deleteQuoteButtonName })
    ).toHaveAttribute('href', '/quote/NRL-000001/delete')
  })

  it('explains why an ineligible quote cannot be deleted', async () => {
    const document = await loadQuotePageWithQuotes(
      ineligibleQuoteFixture,
      'NRL-000003'
    )

    expect(
      queryByRole(document, 'button', { name: deleteQuoteButtonName })
    ).not.toBeInTheDocument()
    expect(document.body).toHaveTextContent(quoteNotDeletableText)
  })

  it('gives the commitment certificate as the reason when the backend keeps a quote that has one', async () => {
    const document = await loadQuotePageWithQuotes(
      committedQuoteFixture,
      committedQuoteFixture[0].reference
    )

    expect(
      queryByRole(document, 'button', { name: deleteQuoteButtonName })
    ).not.toBeInTheDocument()
    expect(document.body).toHaveTextContent(
      deleteBlockedByCommitmentCertificateText
    )
  })

  it('renders a delete button for a quote with a commitment certificate when the backend does not keep it', async () => {
    const document = await loadQuotePageWithQuotes(
      [quoteWithRequestToUseFixture],
      quoteWithRequestToUseFixture.reference
    )

    expect(
      getByRole(document, 'button', { name: deleteQuoteButtonName })
    ).toHaveAttribute('href', '/quote/NRL-000001/delete')
  })

  it('renders the email delivery section with type, status, retry count, send date and Notify link', async () => {
    const document = await loadQuotePageWithQuotes(singleQuoteFixture)

    expect(
      getByRole(document, 'table', { name: emailsSentTabName })
    ).toBeInTheDocument()
    expect(document.body).toHaveTextContent('Email type')
    expect(document.body).toHaveTextContent(quoteResultsEmailTypeText)
    expect(document.body).not.toHaveTextContent('Notification ID')
    expect(document.body).toHaveTextContent('Notify send status')
    expect(document.body).toHaveTextContent('Delivered')
    expect(document.body).toHaveTextContent('Retry count')
    expect(document.body).toHaveTextContent('0')
    expect(document.body).toHaveTextContent('Send requested')
    const viewEmailLink = document.body.querySelector(
      'a[href*="notifications.service.gov.uk/services"]'
    )
    expect(viewEmailLink).toBeInTheDocument()
    expect(viewEmailLink).toHaveTextContent('(view email)')
  })

  it('shows a hyphen for notify send status when no notification id (Notify rejected the send)', async () => {
    const quoteWithNoNotifyId = [
      {
        ...singleQuoteFixture[0],
        emailNotifications: [
          {
            ...singleQuoteFixture[0].emailNotifications[0],
            notifySendStatus: null,
            sendRetryCount: 1,
            notificationId: null,
            notifyStatusUrl: null
          }
        ]
      }
    ]
    const document = await loadQuotePageWithQuotes(quoteWithNoNotifyId)

    expect(document.body).not.toHaveTextContent('Awaiting status')
    expect(document.body).toHaveTextContent('Notify API error')
    expect(
      document.body.querySelector(
        'a[href*="notifications.service.gov.uk/services"]'
      )
    ).not.toBeInTheDocument()
  })

  it('shows the email delivery section with an explanatory message when no notification row exists', async () => {
    const quoteWithNoEmail = [
      {
        ...singleQuoteFixture[0],
        emailNotifications: []
      }
    ]
    const document = await loadQuotePageWithQuotes(quoteWithNoEmail)

    expect(
      getByRole(document, 'heading', { name: emailsSentTabName })
    ).toBeInTheDocument()
    expect(document.body).toHaveTextContent(
      'No email has been sent for this quote. The levy calculation did not complete.'
    )
  })

  it('returns a 404 page for an unknown quote reference', async () => {
    stubQuotesResponse(singleQuoteFixture)

    const response = await getServer().inject({
      method: 'GET',
      url: '/quote/NRL-999999',
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(404)
    expect(response.result).toContain(
      'No quote found with reference NRL-999999'
    )
  })

  it('renders an error message when the backend call fails', async () => {
    mswServer.use(
      http.get(
        quotesEndpoint,
        () =>
          new HttpResponse(null, { status: statusCodes.internalServerError })
      )
    )

    const document = await loadQuotePage()

    expect(document.body).toHaveTextContent('There is a problem')
    expect(document.body).toHaveTextContent(
      'An error occurred getting the quote'
    )
  })
})
