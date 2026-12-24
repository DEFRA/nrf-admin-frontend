// JSDoc typedefs for the quotes the backend's GET /quotes returns, as the
// admin pages read them. The module has no runtime code.

/**
 * A levy calculation: an EDP's current one (levyGbp, with its amounts under
 * the callback's names) or an earlier one (with the recalculation's names).
 * @typedef {object} LevyCalculation
 * @property {string} journey
 * @property {string} calculatedAt ISO date-time the levy was calculated
 * @property {string} [provisionalAmount]
 * @property {string} [amountExcludingVat]
 * @property {string} [inflationAdjustedAmount]
 * @property {string} [amountInflationAdjusted]
 * @property {string} originalBaseAmount
 * @property {string} baseChargePerUnit
 * @property {string} originalBaseChargePerUnit
 * @property {number} units
 * @property {number} modelVersion
 */

/**
 * @typedef {object} Catchment
 * @property {string} label
 * @property {string | null} catchmentId
 * @property {number} catchmentOverlapPercentage
 */

/**
 * @typedef {object} ImpactMeasurement
 * @property {number} amount
 * @property {string} unit
 * @property {{ min: number, max: number }} [band]
 */

/**
 * @typedef {object} Impact
 * @property {ImpactMeasurement} nitrogenTotal
 * @property {ImpactMeasurement} phosphorusTotal
 */

/**
 * @typedef {object} Edp
 * @property {number} edpId
 * @property {string} edpName
 * @property {Impact | null} impact null until the impact assessment is received
 * @property {Catchment[] | null} catchments
 * @property {LevyCalculation} [levyGbp]
 * @property {LevyCalculation[]} [previousLevyCalculations]
 */

/**
 * @typedef {object} EmailNotification
 * @property {string} emailType
 * @property {string | null} notifySendStatus
 * @property {number | null} sendRetryCount
 * @property {string | null} sendRequestAt
 * @property {string | null} [notificationId]
 * @property {string | null} [notifyStatusUrl]
 */

/**
 * @typedef {object} QuoteEmail
 * @property {string} address
 * @property {string | null} [notifySendStatus]
 * @property {string | null} [emailType]
 */

/**
 * The Defra ID user who completed request to use.
 * @typedef {object} RequestToUseUser
 * @property {string} id
 * @property {string | null} defraId
 * @property {string} email
 * @property {string | null} firstName
 * @property {string | null} lastName
 */

/**
 * The developer's organisation: an employee's employer, or the developer an
 * agent acts for.
 * @typedef {object} Organisation
 * @property {string} defraId
 * @property {string | null} name
 * @property {'employee' | 'agent' | null} relationshipType
 */

/**
 * @typedef {object} Address
 * @property {string} addressLine1
 * @property {string} [addressLine2]
 * @property {string} townOrCity
 * @property {string} [county]
 * @property {string} postcode
 */

/**
 * @typedef {object} Amendment
 * @property {boolean} isAmendment
 * @property {boolean | null} [isOriginalNrl]
 * @property {string | null} [originalNrlReference]
 */

/**
 * @typedef {object} Quote
 * @property {string} reference
 * @property {string} createdAt
 * @property {string | null} commitmentCertificateCreatedAt
 * @property {boolean} [deleteEligible] - false when the backend keeps the quote because it has a commitment certificate; true, or absent, when it does not
 * @property {string | null} planningType
 * @property {number | null} housingUnits
 * @property {string[]} [lpaNames] - the local planning authorities the boundary overlaps, distinct and sorted; empty when not recorded
 * @property {{ userInputType: string, filename: string | null, geoJsonWgs84?: string | null }} boundary
 * @property {QuoteEmail} [email]
 * @property {EmailNotification[]} [emailNotifications]
 * @property {RequestToUseUser | null} [user]
 * @property {Organisation | null} [organisation]
 * @property {string | null} [developerFullName]
 * @property {Address | null} [address]
 * @property {Amendment | null} [amendment]
 * @property {Edp[]} edps
 */

/**
 * A quote from the list with what the admin pages worked out about deleting it.
 * @typedef {Quote & import('#/server/common/helpers/can-delete-quote.js').DeleteEligibility} QuoteWithDeleteEligibility
 */

export {}
