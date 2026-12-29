import { createServer } from '#/server/server.js'
import { authenticatedRequest } from '#/test-utils/load-page.js'

describe('#aboutController', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  it('Should provide expected response', async () => {
    const { result, statusCode } = await server.inject({
      method: 'GET',
      url: '/about',
      auth: authenticatedRequest
    })

    expect(result).toEqual(expect.stringContaining('About |'))
    expect(statusCode).toBe(200)
  })
})
