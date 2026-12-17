import { Writable } from 'node:stream'

import { signedInStaff } from '#/test-utils/fixtures/base-prices.js'
import {
  auditedSignedInStaff,
  newerPrivateBetaUser,
  privateBetaUserAuditActions
} from '#/test-utils/fixtures/private-beta-users.js'

// The setup file replaces the audit library with a mock, so that tests can
// check what is passed to it. This file checks the line the real one writes.
vi.unmock('@defra/cdp-auditing')

describe('private beta user audit line', () => {
  it('is written to the audit stream with who made the change and when', async () => {
    const { enableAuditing, setAuditDestination } =
      await import('@defra/cdp-auditing')
    const { auditPrivateBetaUserAdded } = await import('./index.js')

    const line = await new Promise((resolve, reject) => {
      const sink = new Writable({
        write(chunk, _encoding, done) {
          resolve(JSON.parse(String(chunk)))
          done()
        }
      })
      sink.on('error', reject)
      setAuditDestination(sink)
      enableAuditing()
      auditPrivateBetaUserAdded({
        credentials: signedInStaff.credentials,
        email: newerPrivateBetaUser.email,
        requestor: newerPrivateBetaUser.requestor,
        jiraTicket: newerPrivateBetaUser.jiraTicket
      })
    })

    expect(line).toMatchObject({
      'log.level': 'audit',
      event: {
        category: 'admin',
        action: privateBetaUserAuditActions.added
      },
      context: {
        user: auditedSignedInStaff,
        email: newerPrivateBetaUser.email,
        requestor: newerPrivateBetaUser.requestor,
        jiraTicket: newerPrivateBetaUser.jiraTicket
      }
    })
    expect(line.time).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
  })
})
