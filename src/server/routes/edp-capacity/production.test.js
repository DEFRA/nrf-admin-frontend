import { vi } from 'vitest'

// Set before config.js is imported, since convict reads the environment then.
vi.hoisted(() => {
  process.env.ENVIRONMENT = 'prod'
})

import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { signedInStaff } from '#/test-utils/fixtures/base-prices.js'

describe('EDP capacity pages in production', () => {
  const getServer = setupTestServer()

  it('are not there', async () => {
    const response = await getServer().inject({
      method: 'GET',
      url: '/edp-capacity',
      auth: signedInStaff
    })

    expect(response.statusCode).toBe(404)
  })
})
