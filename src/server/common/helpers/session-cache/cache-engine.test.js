import { vi } from 'vitest'

import { Engine as CatboxRedis } from '@hapi/catbox-redis'
import { Engine as CatboxMemory } from '@hapi/catbox-memory'

import { getCacheEngine } from './cache-engine.js'
import { config } from '../../../../config/config.js'

const mockLoggerInfo = vi.fn()
const mockLoggerWarn = vi.fn()

vi.mock('ioredis', () => ({
  ...vi.importActual('ioredis'),
  Cluster: vi.fn(function () {
    return { on: () => ({}) }
  }),
  Redis: vi.fn(function () {
    return { on: () => ({}) }
  })
}))
vi.mock('@hapi/catbox-redis')
vi.mock('@hapi/catbox-memory')
vi.mock('../logging/logger.js', () => ({
  createLogger: () => ({
    info: (...args) => mockLoggerInfo(...args),
    warn: (...args) => mockLoggerWarn(...args)
  })
}))

describe('#getCacheEngine', () => {
  describe('When Redis cache engine has been requested', () => {
    beforeEach(() => {
      getCacheEngine('redis')
    })

    it('Should setup Redis cache', () => {
      expect(CatboxRedis).toHaveBeenCalledWith(expect.any(Object))
    })

    it('Should log expected Redis message', () => {
      expect(mockLoggerInfo).toHaveBeenCalledWith(
        { event: { action: 'session-cache-engine' } },
        'Using Redis session cache'
      )
    })
  })

  describe('When In memory cache engine has been requested', () => {
    beforeEach(() => {
      getCacheEngine()
    })

    it('Should setup In memory cache', () => {
      expect(CatboxMemory).toHaveBeenCalledTimes(1)
    })

    it('Should log expected CatBox memory message', () => {
      expect(mockLoggerInfo).toHaveBeenCalledWith(
        { event: { action: 'session-cache-engine' } },
        'Using Catbox Memory session cache'
      )
    })
  })

  describe('When In memory cache engine has been requested in Production', () => {
    beforeEach(() => {
      config.set('isProduction', true)
      getCacheEngine()
    })

    it('Should log Production warning message', () => {
      expect(mockLoggerWarn).toHaveBeenCalledWith(
        {
          event: {
            action: 'session-cache-engine',
            outcome: 'failure',
            reason: 'memory-cache-in-production'
          }
        },
        'Catbox Memory is for local development only, it should not be used in production!'
      )
    })

    it('Should setup In memory cache', () => {
      expect(CatboxMemory).toHaveBeenCalledTimes(1)
    })

    it('Should log expected message', () => {
      expect(mockLoggerInfo).toHaveBeenCalledWith(
        { event: { action: 'session-cache-engine' } },
        'Using Catbox Memory session cache'
      )
    })
  })
})
