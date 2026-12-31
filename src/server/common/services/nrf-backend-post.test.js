import { delay, HttpResponse } from 'msw'

import { postRequestToBackend } from './nrf-backend.js'
import { config } from '#/config/config.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { serviceApiKey } from '#/test-utils/fixtures/service-api-key.js'
import { captureRequests } from '#/test-utils/msw-capture.js'

const mockLogger = vi.hoisted(() => ({ error: vi.fn() }))
vi.mock('../helpers/logging/logger.js', () => ({
  createLogger: () => mockLogger
}))

const mswServer = setupMswServer()
const url = `${config.get('backend.apiUrl')}/sftp/test-file`

describe('postRequestToBackend', () => {
  it('posts to the backend with its API key and no body, and returns the parsed payload', async () => {
    const original = config.get('backend.apiKey')
    config.set('backend.apiKey', serviceApiKey)
    const requests = captureRequests({
      mswServer,
      method: 'post',
      url,
      respond: () => HttpResponse.json({ ok: true })
    })

    try {
      const { payload } = await postRequestToBackend({
        endpointPath: '/sftp/test-file',
        timeoutMs: 1000
      })

      expect(payload).toEqual({ ok: true })
      expect(requests).toHaveLength(1)
      expect(requests[0].headers.get('x-api-key')).toBe(serviceApiKey)
      expect(requests[0].body).toBeUndefined()
    } finally {
      config.set('backend.apiKey', original)
    }
  })

  it('sends a payload as JSON when given one', async () => {
    const requests = captureRequests({
      mswServer,
      method: 'post',
      url,
      respond: () => HttpResponse.json({ ok: true })
    })

    await postRequestToBackend({
      endpointPath: '/sftp/test-file',
      timeoutMs: 1000,
      payload: { fileType: 'NRLCUST' }
    })

    expect(JSON.parse(requests[0].body)).toEqual({ fileType: 'NRLCUST' })
    expect(requests[0].headers.get('content-type')).toMatch(
      /^application\/json/
    )
  })

  it('gives up, logs and rethrows when the backend takes longer than the time limit', async () => {
    captureRequests({
      mswServer,
      method: 'post',
      url,
      respond: async () => {
        await delay(500)
        return HttpResponse.json({ ok: true })
      }
    })

    await expect(
      postRequestToBackend({ endpointPath: '/sftp/test-file', timeoutMs: 50 })
    ).rejects.toThrow('Client request timeout')
    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.any(Error),
      'Backend post request failed'
    )
  })
})
