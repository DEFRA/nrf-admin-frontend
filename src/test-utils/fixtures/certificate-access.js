import { INTERNAL_STAFF_ACCESS_TYPES } from '@defra/nrf-library'
import { signedInStaff } from './base-prices.js'

const { email, displayName } = signedInStaff.credentials

export const newerAccess = {
  id: 8,
  email: 'Sam.Staff@defra.gov.uk',
  accessType: INTERNAL_STAFF_ACCESS_TYPES.commitmentCertificate,
  createdByEmail: email,
  createdByName: displayName,
  createdAt: '2026-12-01T09:30:00Z'
}

export const olderAccess = {
  id: 7,
  email: 'pat.planner@naturalengland.org.uk',
  accessType: INTERNAL_STAFF_ACCESS_TYPES.commitmentCertificate,
  createdByEmail: 'grace.hopper@defra.gov.uk',
  createdByName: 'Grace Hopper',
  createdAt: '2026-06-01T10:00:00Z'
}
