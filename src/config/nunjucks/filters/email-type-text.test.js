import {
  commitmentCertificateEmailTypeText,
  quoteResultsEmailTypeText
} from '#/test-utils/fixtures/quotes.js'
import { emailTypeText } from './email-type-text.js'

describe('emailTypeText', () => {
  it.each([
    ['quote_results', quoteResultsEmailTypeText],
    ['resend_quote_link', 'Resend quote link'],
    ['retrieve_quote_link', 'Retrieve quote link'],
    ['commitment_certificate_link', commitmentCertificateEmailTypeText],
    ['a_type_added_later', 'a_type_added_later'],
    [null, null],
    [undefined, undefined]
  ])('shows %s as %s', (value, text) => {
    expect(emailTypeText(value)).toBe(text)
  })
})
