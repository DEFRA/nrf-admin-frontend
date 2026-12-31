import { HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { config } from '../../../config/config.js'
import { serviceApiKey } from '../../../test-utils/fixtures/service-api-key.js'
import { captureOn, failWith } from '../../../test-utils/msw-capture.js'
import { setupMswServer } from '../../../test-utils/setup-msw-server.js'
import { callBackend, getRequestFromBackend } from './nrf-backend.js'

const capture = captureOn(setupMswServer())

const backendUrl = config.get('backend.apiUrl')
const API_KEY_CONFIG = 'backend.apiKey'
const originalApiKey = config.get(API_KEY_CONFIG)

const mockLogger = vi.hoisted(() => ({
  error: vi.fn(),
  info: vi.fn(),
  warn: vi.fn()
}))

vi.mock('../helpers/logging/logger.js', () => ({
  createLogger: () => mockLogger
}))

afterEach(() => config.set(API_KEY_CONFIG, originalApiKey))

describe('getRequestFromBackend', () => {
  const endpointPath = '/quotes'
  const quotesUrl = `${backendUrl}${endpointPath}`

  it('calls the correct URL, with no API key when none is set, and returns the response', async () => {
    config.set(API_KEY_CONFIG, '')
    const quotes = [{ reference: 'NRL-000001' }]
    const requests = capture('get', quotesUrl, () => HttpResponse.json(quotes))

    const { payload } = await getRequestFromBackend({ endpointPath })

    expect(payload).toEqual(quotes)
    expect(requests[0].headers.has('x-api-key')).toBe(false)
  })

  it('includes the x-api-key header when backend.apiKey is set', async () => {
    config.set(API_KEY_CONFIG, serviceApiKey)
    const requests = capture('get', quotesUrl, () => HttpResponse.json([]))

    await getRequestFromBackend({ endpointPath })

    expect(requests[0].headers.get('x-api-key')).toBe(serviceApiKey)
  })

  it('logs and rethrows when the request fails', async () => {
    capture('get', quotesUrl, () => HttpResponse.error())

    await expect(getRequestFromBackend({ endpointPath })).rejects.toThrow(
      'Client request error'
    )

    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.any(Error),
      'Backend request failed'
    )
  })
})

describe('callBackend', () => {
  const endpointPath = '/things'
  const thingsUrl = `${backendUrl}${endpointPath}`

  beforeEach(() => config.set(API_KEY_CONFIG, serviceApiKey))

  it('returns the payload, sending the body as JSON with the api key', async () => {
    const requests = capture('post', thingsUrl, () =>
      HttpResponse.json({ id: 1 })
    )

    const result = await callBackend({
      method: 'post',
      endpointPath,
      body: { name: 'x' },
      action: 'Unable to add thing'
    })

    expect(result).toEqual({ payload: { id: 1 } })
    expect(JSON.parse(requests[0].body)).toEqual({ name: 'x' })
    expect(requests[0].headers.get('x-api-key')).toBe(serviceApiKey)
  })

  it('sends no payload when there is no body', async () => {
    const requests = capture('delete', `${thingsUrl}/1`, () =>
      HttpResponse.json({})
    )

    await callBackend({
      method: 'delete',
      endpointPath: `${endpointPath}/1`,
      action: 'Unable to delete thing'
    })

    expect(requests).toHaveLength(1)
    expect(requests[0].body).toBeUndefined()
  })

  it('returns the failure and its status code instead of throwing', async () => {
    const action = 'Unable to fetch things'
    capture('get', thingsUrl, failWith(409, {}))

    const result = await callBackend({ method: 'get', endpointPath, action })

    expect(result).toEqual({ error: action, statusCode: 409 })
    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.any(Error),
      `${action} failed - statusCode: 409`
    )
  })
})
