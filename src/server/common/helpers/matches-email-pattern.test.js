import {
  allowedStaffEmails,
  configuredAllowedEmails,
  defaultAllowedEmails,
  disallowedStaffEmails
} from '#/test-utils/fixtures/certificate-access.js'

import { matchesEmailPattern } from './matches-email-pattern.js'

const [domain, address] = configuredAllowedEmails

describe('matchesEmailPattern', () => {
  it.each(allowedStaffEmails)('matches %s by its domain', (email) => {
    expect(matchesEmailPattern({ email, patterns: defaultAllowedEmails })).toBe(
      true
    )
  })

  it.each(disallowedStaffEmails)('does not match %s', (email) => {
    expect(matchesEmailPattern({ email, patterns: defaultAllowedEmails })).toBe(
      false
    )
  })

  it('matches an address given in full, ignoring case', () => {
    expect(
      matchesEmailPattern({ email: address.toUpperCase(), patterns: [address] })
    ).toBe(true)
  })

  it('does not treat an address given in full as a suffix', () => {
    expect(
      matchesEmailPattern({ email: `other.${address}`, patterns: [address] })
    ).toBe(false)
  })

  it('ignores case and spaces in a pattern', () => {
    expect(
      matchesEmailPattern({
        email: `name${domain}`,
        patterns: [` ${domain.toUpperCase()} `]
      })
    ).toBe(true)
  })

  it.each([[[]], [['  ']]])(
    'matches nothing when the patterns are %j',
    (patterns) => {
      expect(matchesEmailPattern({ email: `name${domain}`, patterns })).toBe(
        false
      )
    }
  )
})
