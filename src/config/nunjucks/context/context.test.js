import { vi } from 'vitest'

const mockReadFileSync = vi.fn()
const mockLoggerError = vi.fn()

vi.mock('node:fs', async () => {
  const nodeFs = await import('node:fs')

  return {
    ...nodeFs,
    readFileSync: () => mockReadFileSync()
  }
})
vi.mock('../../../server/common/helpers/logging/logger.js', () => ({
  createLogger: () => ({ error: (...args) => mockLoggerError(...args) })
}))
vi.mock(import('#/config/config.js'), async (importOriginal) => {
  const originalModule = await importOriginal()
  return {
    config: {
      get(key) {
        if (key === 'isProduction') return true
        return originalModule.config.get(key)
      }
    }
  }
})

describe('context and cache', () => {
  beforeEach(() => {
    mockReadFileSync.mockReset()
    mockLoggerError.mockReset()
    vi.resetModules()
  })

  describe('#context', () => {
    const mockRequest = { path: '/', auth: { isAuthenticated: true } }

    describe('When Vite manifest file read succeeds', () => {
      let contextImport
      let contextResult

      beforeAll(async () => {
        contextImport = await import('./context.js')
      })

      beforeEach(() => {
        // Return JSON string
        mockReadFileSync.mockReturnValue(`{
        "application.js": "javascripts/application.js",
        "stylesheets/application.scss": "stylesheets/application.css"
      }`)

        contextResult = contextImport.context(mockRequest)
      })

      it('Should provide expected context', () => {
        expect(contextResult).toEqual({
          assetPath: '/public/assets',
          breadcrumbs: [],
          getAssetPath: expect.any(Function),
          navigation: [
            { href: '/', text: 'Quotes', active: true },
            { href: '/base-prices', text: 'Base prices', active: false },
            {
              href: '/inflation-index',
              text: 'Inflation index',
              active: false
            },
            { href: '/map-tile-cache', text: 'Map tile cache', active: false },
            {
              href: '/certificate-access',
              text: 'Certificate access',
              active: false
            },
            {
              href: '/private-beta-users',
              text: 'Private beta users',
              active: false
            },
            {
              href: '/sscl-file-exchange',
              text: 'SSCL file exchange',
              active: false
            },
            {
              href: '/edp-capacity',
              text: 'EDP capacity',
              active: false
            },
            { href: '/sign-out', text: 'Sign out' }
          ],
          serviceName: 'Nature Restoration Fund Admin',
          serviceUrl: '/'
        })
      })

      describe('With valid asset path', () => {
        it('Should provide expected asset path', () => {
          expect(contextResult.getAssetPath('application.js')).toBe(
            '/public/application.js'
          )
        })
      })

      describe('With invalid asset path', () => {
        it('Should provide expected asset', () => {
          expect(contextResult.getAssetPath('an-image.png')).toBe(
            '/public/an-image.png'
          )
        })
      })
    })

    describe('When Vite manifest file read fails', () => {
      let contextImport

      beforeAll(async () => {
        contextImport = await import('./context.js')
      })

      beforeEach(() => {
        mockReadFileSync.mockReturnValue(new Error('File not found'))

        contextImport.context(mockRequest)
      })

      it('Should log that the Vite Manifest file is not available', () => {
        expect(mockLoggerError).toHaveBeenCalledWith(
          expect.any(Error),
          'Vite manifest.json not found'
        )
      })
    })
  })

  describe('#context cache', () => {
    const mockRequest = { path: '/', auth: { isAuthenticated: true } }
    let contextResult

    describe('Vite manifest file cache', () => {
      let contextImport

      beforeAll(async () => {
        contextImport = await import('./context.js')
      })

      beforeEach(() => {
        // Return JSON string
        mockReadFileSync.mockReturnValue(`{
        "application.js": "javascripts/application.js",
        "stylesheets/application.scss": "stylesheets/application.css"
      }`)

        contextResult = contextImport.context(mockRequest)
      })

      it('Should read file', () => {
        expect(mockReadFileSync).toHaveBeenCalled()
      })

      it('Should use cache', () => {
        expect(mockReadFileSync).not.toHaveBeenCalled()
      })

      it('Should provide expected context', () => {
        expect(contextResult).toEqual({
          assetPath: '/public/assets',
          breadcrumbs: [],
          getAssetPath: expect.any(Function),
          navigation: [
            { href: '/', text: 'Quotes', active: true },
            { href: '/base-prices', text: 'Base prices', active: false },
            {
              href: '/inflation-index',
              text: 'Inflation index',
              active: false
            },
            { href: '/map-tile-cache', text: 'Map tile cache', active: false },
            {
              href: '/certificate-access',
              text: 'Certificate access',
              active: false
            },
            {
              href: '/private-beta-users',
              text: 'Private beta users',
              active: false
            },
            {
              href: '/sscl-file-exchange',
              text: 'SSCL file exchange',
              active: false
            },
            {
              href: '/edp-capacity',
              text: 'EDP capacity',
              active: false
            },
            { href: '/sign-out', text: 'Sign out' }
          ],
          serviceName: 'Nature Restoration Fund Admin',
          serviceUrl: '/'
        })
      })
    })
  })
})
