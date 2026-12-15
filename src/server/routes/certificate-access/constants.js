import { INTERNAL_STAFF_ACCESS_TYPES } from '@defra/nrf-library'

export const ACCESS_TYPE = INTERNAL_STAFF_ACCESS_TYPES.commitmentCertificate

export const certificateAccessPath = '/certificate-access'
export const addCertificateAccessPath = '/certificate-access/add'
export const removeCertificateAccessPath = (id) =>
  `${certificateAccessPath}/${id}/remove`

export const ALLOWED_EMAIL_DOMAINS = [
  '@defra.gov.uk',
  '@defra.onmicrosoft.com',
  '@naturalengland.org.uk'
]
