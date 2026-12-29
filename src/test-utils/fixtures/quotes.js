export const LPA_BROADLAND = 'Broadland District'
export const LPA_NORTH_NORFOLK = 'North Norfolk District'
/** An LPA name holding markup, which the page must show as text. */
export const LPA_WITH_MARKUP = '<b>Broadland</b>'

/**
 * A figure of a thousand or more housing units, and the figure as the admin
 * shows it, with a comma between the thousands.
 */
export const housingUnitsInThousands = 1200
export const housingUnitsInThousandsText = '1,200'

export const singleQuoteFixture = [
  {
    id: 1,
    reference: 'NRL-000001',
    createdAt: '2026-03-23T00:00:00.000Z',
    planningType: 'full-planning-permission',
    housingUnits: 10,
    lpaNames: [LPA_BROADLAND],
    boundary: {
      geoJsonWgs84: '{"type":"Polygon"}',
      userInputType: 'draw',
      filename: null
    },
    email: {
      address: 'developer@housebuilder.com',
      sendRequestAt: '2026-03-23T10:00:00.000Z',
      notifySendStatus: 'delivered',
      emailType: 'quote_results',
      sendRetryCount: 0,
      notifyStatusUrl:
        'https://www.notifications.service.gov.uk/services/a76741a1-42be-4231-ae74-15ec14b81a11/notification/47cbb989-9546-418c-8828-232c3dc57537'
    },
    emailNotifications: [
      {
        emailType: 'quote_results',
        notifySendStatus: 'delivered',
        sendRetryCount: 0,
        sendRequestAt: '2026-03-23T10:00:00.000Z',
        notificationId: '47cbb989-9546-418c-8828-232c3dc57537',
        notifyStatusUrl:
          'https://www.notifications.service.gov.uk/services/a76741a1-42be-4231-ae74-15ec14b81a11/notification/47cbb989-9546-418c-8828-232c3dc57537'
      }
    ],
    disableAnalyticsAudit: false,
    deleteEligible: true,
    commitmentCertificate: null,
    edps: [
      {
        edpId: 42,
        edpName: 'Norfolk Fens East',
        impact: {
          nitrogenTotal: {
            amount: 80,
            unit: 'kg/yr'
          },
          phosphorusTotal: {
            amount: 60,
            unit: 'kg/yr'
          }
        },
        catchments: [
          {
            label: 'Broads SAC',
            catchmentId: '27',
            catchmentOverlapPercentage: 67.4
          },
          {
            label: 'River Wensum SAC',
            catchmentId: '29',
            catchmentOverlapPercentage: 32.6
          }
        ],
        levyGbp: {
          amountExcludingVat: '999.00',
          amountInflationAdjusted: '999.00',
          baseAmount: '999.00',
          modelVersion: 1,
          journey: 'quote',
          createdAt: '2026-09-14T10:30:20.000Z',
          calculatedAt: '2026-09-14T10:30:15.000Z',
          originalBaseAmount: '999.00',
          baseChargePerUnit: '99.90',
          originalBaseChargePerUnit: '99.90',
          units: 10
        }
      }
    ],
    levyGbp: {
      levyAmountExcludingVat: 999,
      levyAmountInflationAdjusted: 999
    }
  }
]

export const multipleQuotesFixture = [
  {
    id: 2,
    reference: 'NRL-000002',
    createdAt: '2026-04-01T10:00:00.000Z',
    planningType: 'outline-planning-permission',
    housingUnits: 5,
    boundary: {
      geoJsonWgs84: '{"type":"Polygon"}',
      userInputType: 'upload',
      filename: 'boundary.shp'
    },
    email: {
      address: 'another@developer.com',
      sendRequestAt: '2026-04-01T10:05:00.000Z',
      notifySendStatus: 'sending',
      emailType: 'quote_results',
      sendRetryCount: 3,
      notifyStatusUrl: null
    },
    emailNotifications: [
      {
        emailType: 'quote_results',
        notifySendStatus: 'sending',
        sendRetryCount: 3,
        sendRequestAt: '2026-04-01T10:05:00.000Z',
        notificationId: null,
        notifyStatusUrl: null
      }
    ],
    disableAnalyticsAudit: false,
    deleteEligible: true,
    commitmentCertificate: null,
    edps: [],
    levyGbp: null
  },
  ...singleQuoteFixture
]

// A quote created with an address outside the approved delete list. The
// backend always reports deleteEligible true — the admin app's
// own email check decides it is not deletable.
export const ineligibleQuoteFixture = [
  {
    ...singleQuoteFixture[0],
    reference: 'NRL-000003',
    email: {
      ...singleQuoteFixture[0].email,
      address: 'genuine.customer@example.com'
    }
  }
]

// Shape the quote API will return once the levy breakdown fields (units,
// base charge price per unit, rounded price, inflation rate) are plumbed
// through impact-assessor and nrf-backend. Values mirror the levy breakdown example in the spec.
export const quoteWithLevyBreakdownFixture = {
  ...singleQuoteFixture[0],
  edps: [
    {
      ...singleQuoteFixture[0].edps[0],
      levyGbp: {
        units: 10,
        baseChargePerUnit: '2675.0000',
        roundedBaseChargePerUnit: '2675.00',
        amountExcludingVat: '26750.00',
        amountInflationAdjusted: '28187.50',
        baseAmount: '26750.00',
        inflationRate: 0.05,
        modelVersion: 1
      }
    }
  ],
  levyGbp: {
    levyAmountExcludingVat: 26750.0,
    levyAmountInflationAdjusted: 28187.5
  }
}

export const quoteWithLevyHistoryFixture = {
  ...singleQuoteFixture[0],
  edps: [
    {
      ...singleQuoteFixture[0].edps[0],
      levyGbp: {
        amountExcludingVat: '30000.00',
        amountInflationAdjusted: '31000.00',
        baseAmount: '30000.00',
        modelVersion: 2,
        journey: 'request_to_use',
        createdAt: '2026-11-17T12:00:05.000Z',
        calculatedAt: '2026-11-17T12:00:00.000Z',
        originalBaseAmount: '25000.00',
        baseChargePerUnit: '3000.00',
        originalBaseChargePerUnit: '2500.00',
        units: 10
      },
      previousLevyCalculations: [
        {
          journey: 'quote',
          createdAt: '2026-09-14T10:30:20.000Z',
          calculatedAt: '2026-09-14T10:30:15.000Z',
          provisionalAmount: '26750.00',
          inflationAdjustedAmount: '26750.00',
          originalBaseAmount: '26750.00',
          baseChargePerUnit: '2675.00',
          originalBaseChargePerUnit: '2675.00',
          units: 10,
          modelVersion: 1
        }
      ]
    }
  ],
  levyGbp: {
    levyAmountExcludingVat: 30000,
    levyAmountInflationAdjusted: 31000
  }
}

// The request to use answers the backend returns once a user has completed
// request to use under an organisation, for an amendment to a permission that
// was committed to the levy
export const requestToUseAnswers = {
  userId: 'f3b1c2d4-0000-4000-8000-000000000001',
  user: {
    id: 'f3b1c2d4-0000-4000-8000-000000000001',
    defraId: 'defra-user-1',
    email: 'signed.in@housebuilder.com',
    firstName: 'Sam',
    lastName: 'Developer'
  },
  organisation: {
    defraId: 'defra-org-1',
    name: 'Housebuilder Ltd',
    relationshipType: 'agent'
  },
  developerFullName: 'Trevor Barker',
  address: {
    addressLine1: '2 Test Road',
    addressLine2: 'Floor 3',
    townOrCity: 'Leeds',
    county: 'West Yorkshire',
    postcode: 'LS1 1AA'
  },
  amendment: {
    isAmendment: true,
    isOriginalNrl: true,
    originalNrlReference: 'NRL-000042'
  }
}

/**
 * A quote as backend GET /quotes returns it once it has a certificate: the
 * committed EDP rows, calculated in request to use, are under the certificate,
 * their impact is listed apart and the top level has no edps.
 * @param {object} params
 * @param {import('#/server/common/types/quote.js').Quote} params.quote
 * @param {string} params.createdAt - ISO date-time the certificate was created
 * @returns {import('#/server/common/helpers/with-certificate-values.js').BackendQuote}
 */
const certified = ({ quote: { edps, ...quote }, createdAt }) => ({
  ...quote,
  commitmentCertificate: {
    createdAt,
    edps: edps.map(({ impact, catchments, levyGbp, ...edp }) => ({
      ...edp,
      levyGbp: {
        ...levyGbp,
        journey: 'request_to_use',
        createdAt,
        calculatedAt: createdAt
      }
    }))
  },
  edpImpacts: edps.map(({ edpId, impact, catchments }) => ({
    edpId,
    impact,
    catchments
  }))
})

const requestToUseCertificateCreatedAt = '2026-10-02T09:00:00.000Z'

// The committed EDP of a quote with a certificate, with the calculation made
// before request to use
const [edpWithLevyHistory] = quoteWithLevyHistoryFixture.edps
export const committedEdp = {
  ...edpWithLevyHistory,
  levyGbp: {
    ...edpWithLevyHistory.levyGbp,
    createdAt: requestToUseCertificateCreatedAt,
    calculatedAt: requestToUseCertificateCreatedAt
  }
}

export const quoteWithRequestToUseFixture = certified({
  quote: {
    ...singleQuoteFixture[0],
    edps: [committedEdp],
    ...requestToUseAnswers
  },
  createdAt: requestToUseCertificateCreatedAt
})

// A committed quote from a backend that predates the certificate object
const { commitmentCertificate: _noCertificate, ...oldBackendQuote } =
  singleQuoteFixture[0]
export const oldBackendCommittedQuoteFixture = {
  ...oldBackendQuote,
  commitmentCertificateCreatedAt: requestToUseCertificateCreatedAt,
  ...requestToUseAnswers
}

// singleQuoteFixture with a nitrogen total big enough for a thousands separator
const [largeImpactEdp] = singleQuoteFixture[0].edps
export const quoteWithLargeImpactFixture = {
  ...singleQuoteFixture[0],
  edps: [
    {
      ...largeImpactEdp,
      impact: {
        ...largeImpactEdp.impact,
        nitrogenTotal: {
          ...largeImpactEdp.impact.nitrogenTotal,
          amount: 1234.5
        }
      }
    }
  ]
}

// How the quote page shows quoteWithLargeImpactFixture's nitrogen total
export const largeNitrogenTotalText = '1,234.5'

// A second EDP whose impact assessment has not arrived; the backend returns
// null for impact and catchments together until it does
export const PENDING_EDP_NAME = 'Norfolk Fens West'
export const pendingImpactEdp = {
  ...largeImpactEdp,
  edpId: 43,
  edpName: PENDING_EDP_NAME,
  impact: null,
  catchments: null
}

// quoteWithLargeImpactFixture with a second EDP still awaiting its assessment
export const quoteWithTwoEdpsFixture = {
  ...quoteWithLargeImpactFixture,
  edps: [...quoteWithLargeImpactFixture.edps, pendingImpactEdp]
}

// When the commitment certificate was created, for a quote that has one but
// was certified before request to use details were saved
export const certificateCreatedAt = '2026-01-02T14:30:00.000Z'
export const certifiedBeforeDetailsSavedQuoteFixture = certified({
  quote: singleQuoteFixture[0],
  createdAt: certificateCreatedAt
})

// How the quote pages show singleQuoteFixture's planning type
export const fullPlanningPermissionText = 'Full planning permission'

// How the quote page's emails table labels an email type
export const quoteResultsEmailTypeText = 'Quote results'
export const commitmentCertificateEmailTypeText = 'Commitment certificate'

// The email a completed request to use sends the signed-in user, with the link to
// the commitment certificate: its notification record as the backend returns
// it once Notify has reported a permanent failure
export const commitmentCertificateEmailNotification = {
  ...singleQuoteFixture[0].emailNotifications[0],
  emailType: 'commitment_certificate_link',
  notifySendStatus: 'permanent-failure',
  sendRequestAt: '2026-10-02T09:05:00.000Z'
}

// A quote whose request to use sent the commitment certificate email to the
// signed-in user, whose address differs from the quote's
export const quoteWithCertificateEmailFixture = {
  ...quoteWithRequestToUseFixture,
  emailNotifications: [
    ...quoteWithRequestToUseFixture.emailNotifications,
    commitmentCertificateEmailNotification
  ]
}

// The request to use address as the developer tab shows it, one line per row
export const requestToUseAddressHtml = Object.values(
  requestToUseAnswers.address
).join('<br>')

export const NE_OPERATIONS_EMAIL_TYPE = 'ne_operations_certificate'
export const NE_OPERATIONS_RECIPIENT = 'Natural England operations team'

/**
 * A quote whose request to use emailed the Natural England operations team
 * as well as the developer.
 */
export const quoteWithOperationsEmailFixture = {
  ...singleQuoteFixture[0],
  emailNotifications: [
    ...singleQuoteFixture[0].emailNotifications,
    {
      emailType: NE_OPERATIONS_EMAIL_TYPE,
      notifySendStatus: 'temporary-failure',
      sendRetryCount: 1,
      sendRequestAt: '2026-03-24T09:00:00.000Z',
      notificationId: '6a1c3d52-1f0e-4b7a-9d2e-0c5b8f7e4a11',
      notifyStatusUrl: null
    }
  ]
}

/**
 * A quote whose boundary crosses two LPAs.
 */
export const quoteWithTwoLpasFixture = {
  ...singleQuoteFixture[0],
  lpaNames: [LPA_BROADLAND, LPA_NORTH_NORFOLK]
}

/**
 * A quote saved before LPAs were recorded, or whose lookup failed.
 */
export const quoteWithoutLpasFixture = {
  ...singleQuoteFixture[0],
  lpaNames: []
}

// How the admin labels the applicant type of requestToUseAnswers' agent, and
// of a user who completed request to use with no organisation
export const agentApplicantTypeText = 'Agent'
export const individualApplicantTypeText = 'Individual'

// A quote whose original and certificate emails are both outside the approved
// delete list
export const quoteWithOnlyCustomerEmailsFixture = {
  ...quoteWithRequestToUseFixture,
  reference: ineligibleQuoteFixture[0].reference,
  email: ineligibleQuoteFixture[0].email
}

// How the quotes table shows quoteWithRequestToUseFixture's certificate date,
// with non-breaking spaces so that it wraps only before the time
export const requestToUseCertificateCreatedText =
  '2\u00a0Oct\u00a02026 at\u00a009:00'

// A quote created with an address outside the approved delete list, whose
// request to use was completed by a Defra ID user with an approved address, so
// it can be deleted
export const customerQuoteCompletedByApprovedUserFixture = {
  ...quoteWithRequestToUseFixture,
  reference: ineligibleQuoteFixture[0].reference,
  email: ineligibleQuoteFixture[0].email,
  user: {
    ...requestToUseAnswers.user,
    email: singleQuoteFixture[0].email.address
  }
}

// Two quotes whose dates and housing units sort in a different order as the
// table shows them than as values. NRL-000001 is the older quote, with fewer
// housing units and the later certificate
export const quotesToSortFixture = [
  certified({
    quote: { ...singleQuoteFixture[0], housingUnits: 5 },
    createdAt: '2026-11-15T09:00:00.000Z'
  }),
  certified({
    quote: {
      ...multipleQuotesFixture[0],
      housingUnits: housingUnitsInThousands
    },
    createdAt: '2026-05-02T09:00:00.000Z'
  })
]

// How the quote pages label a quote's two emails
export const originalEmailLabel = 'Original email'
export const certificateEmailLabel = 'Certificate email'

// What the pages say when neither of a quote's emails is approved
export const quoteNotDeletableText =
  'This quote cannot be deleted because neither its original email nor its certificate email is an approved internal address.'

// Column headings and the select all checkbox's label in the quotes table
export const unitsHeading = 'Units'
export const certificateCreatedHeading = 'Certificate created'
export const selectAllQuotesLabel = 'Select all eligible quotes'
export const quoteCreatedLabel = 'Quote created'
