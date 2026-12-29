const productionSecrets = [
  'BACKEND_API_KEY',
  'FRONTEND_API_KEY',
  'DATA_SYNC_TOKEN',
  'IMPACT_ASSESSOR_API_KEY',
  'UPLOAD_API_BEARER_TOKEN',
  'CDP_UPLOADER_URL',
  'CDP_UPLOADER_S3_BUCKET',
  'AZURE_IDENTITY_POOL_ID'
]

const loadProductionConfig = () => import('./config.js')

describe('config in production', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.stubEnv('NODE_ENV', 'production')
    for (const envName of productionSecrets) {
      vi.stubEnv(envName, 'set')
    }
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('loads when every secret is set', async () => {
    await expect(loadProductionConfig()).resolves.toHaveProperty('config')
  })

  it.each([
    'UPLOAD_API_BEARER_TOKEN',
    'CDP_UPLOADER_URL',
    'CDP_UPLOADER_S3_BUCKET'
  ])('refuses to load when %s is empty', async (envName) => {
    vi.stubEnv(envName, '')

    await expect(loadProductionConfig()).rejects.toThrow(
      `${envName} is required in production`
    )
  })
})
