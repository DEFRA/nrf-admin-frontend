import { vi } from 'vitest'
import crumb from '@hapi/crumb'

import { getCsrf } from './csrf.js'

const mockConfigGet = vi.hoisted(() => vi.fn().mockReturnValue(false))

vi.mock('#/config/config.js', () => ({
  config: {
    get: mockConfigGet
  }
}))

describe('csrf', () => {
  beforeEach(() => {
    mockConfigGet.mockReturnValue(false)
  })

  it('uses the crumb plugin with the csrfToken key', () => {
    expect(getCsrf().plugin).toBe(crumb)
    expect(getCsrf().options.key).toBe('csrfToken')
    expect(getCsrf().options.size).toBe(43)
  })

  it('sends the cookie on cross-site navigations but not cross-site posts', () => {
    expect(getCsrf().options.cookieOptions.isSameSite).toBe('Lax')
  })

  it('only marks the cookie secure in production', () => {
    expect(getCsrf().options.cookieOptions.isSecure).toBe(false)

    mockConfigGet.mockReturnValue(true)
    expect(getCsrf().options.cookieOptions.isSecure).toBe(true)
  })

  describe('skip', () => {
    it.each(['/base-prices/add', '/sscl-file-exchange/test-file'])(
      'does not skip the browser form route %s outside the test environment',
      (path) => {
        expect(getCsrf().options.skip({ path })).toBe(false)
      }
    )

    it('skips every route in the test environment', () => {
      mockConfigGet.mockReturnValue(true)
      expect(getCsrf().options.skip({ path: '/base-prices/add' })).toBe(true)
    })

    it.each([
      '/api/data-sync',
      '/api/uploads/initiate',
      '/upload-and-scan/abc',
      '/auth/callback'
    ])('skips %s, which is not a browser form', (path) => {
      expect(getCsrf().options.skip({ path })).toBe(true)
    })
  })
})
