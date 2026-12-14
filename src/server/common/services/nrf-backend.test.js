import { vi } from 'vitest'
import Wreck from '@hapi/wreck'

import { config } from '../../../config/config.js'
import { callBackend, getRequestFromBackend } from './nrf-backend.js'

const backendUrl = config.get('backend.apiUrl')
const API_KEY_CONFIG = 'backend.apiKey'

vi.mock('@hapi/wreck')

const mockLogger = vi.hoisted(() => ({
  error: vi.fn(),
  info: vi.fn(),
  warn: vi.fn()
}))

vi.mock('../helpers/logging/logger.js', () => ({
  createLogger: () => mockLogger
}))

describe('getRequestFromBackend', () => {
  it('calls the correct URL and returns the response', async () => {
    const mockResponse = { payload: [{ reference: 'NRL-000001' }] }
    vi.mocked(Wreck.get).mockResolvedValue(mockResponse)

    const result = await getRequestFromBackend({ endpointPath: '/quotes' })

    expect(Wreck.get).toHaveBeenCalledWith(`${backendUrl}/quotes`, {
      json: true,
      headers: {}
    })
    expect(result).toBe(mockResponse)
  })

  it('includes the x-api-key header when backend.apiKey is set', async () => {
    vi.mocked(Wreck.get).mockResolvedValue({ payload: [] })

    const original = config.get(API_KEY_CONFIG)
    config.set(API_KEY_CONFIG, 'secret-key')
    try {
      await getRequestFromBackend({ endpointPath: '/quotes' })
    } finally {
      config.set(API_KEY_CONFIG, original)
    }

    expect(Wreck.get).toHaveBeenCalledWith(`${backendUrl}/quotes`, {
      json: true,
      headers: { 'x-api-key': 'secret-key' }
    })
  })

  it('logs and rethrows when the request fails', async () => {
    const error = new Error('Network error')
    vi.mocked(Wreck.get).mockRejectedValue(error)

    await expect(
      getRequestFromBackend({ endpointPath: '/quotes' })
    ).rejects.toThrow('Network error')

    expect(mockLogger.error).toHaveBeenCalledWith(
      error,
      'Backend request failed'
    )
  })
})

describe('callBackend', () => {
  it('returns the payload, sending the body as JSON with the api key', async () => {
    vi.mocked(Wreck.post).mockResolvedValue({ payload: { id: 1 } })
    const original = config.get(API_KEY_CONFIG)
    config.set(API_KEY_CONFIG, 'secret-key')

    const result = await callBackend({
      method: 'post',
      endpointPath: '/things',
      body: { name: 'x' },
      action: 'Unable to add thing'
    })

    config.set(API_KEY_CONFIG, original)
    expect(result).toEqual({ payload: { id: 1 } })
    expect(Wreck.post).toHaveBeenCalledWith(
      `${backendUrl}/things`,
      expect.objectContaining({
        json: true,
        payload: { name: 'x' },
        headers: expect.objectContaining({ 'x-api-key': 'secret-key' })
      })
    )
  })

  it('sends no payload when there is no body', async () => {
    vi.mocked(Wreck.delete).mockResolvedValue({ payload: {} })

    await callBackend({
      method: 'delete',
      endpointPath: '/things/1',
      action: 'Unable to delete thing'
    })

    expect(Wreck.delete).toHaveBeenCalledWith(
      `${backendUrl}/things/1`,
      expect.not.objectContaining({ payload: expect.anything() })
    )
  })

  it('returns the failure and its status code instead of throwing', async () => {
    vi.mocked(Wreck.get).mockRejectedValue(
      Object.assign(new Error('conflict'), {
        isBoom: true,
        output: { statusCode: 409 }
      })
    )

    const result = await callBackend({
      method: 'get',
      endpointPath: '/things',
      action: 'Unable to fetch things'
    })

    expect(result).toEqual({ error: 'Unable to fetch things', statusCode: 409 })
    expect(mockLogger.error).toHaveBeenCalled()
  })
})
