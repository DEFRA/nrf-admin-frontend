import { Engine as CatboxRedis } from '@hapi/catbox-redis'
import { Engine as CatboxMemory } from '@hapi/catbox-memory'

import { createLogger } from '../logging/logger.js'
import { buildRedisClient } from '../redis-client.js'
import { config } from '#/config/config.js'

const sessionCacheEngineAction = 'session-cache-engine'

export function getCacheEngine(engine) {
  const logger = createLogger()

  if (engine === 'redis') {
    logger.info(
      { event: { action: sessionCacheEngineAction } },
      'Using Redis session cache'
    )
    const redisClient = buildRedisClient(config.get('redis'))
    return new CatboxRedis({ client: redisClient })
  }

  if (config.get('isProduction')) {
    const message =
      'Catbox Memory is for local development only, it should not be used in production!'
    logger.warn(
      {
        event: {
          action: sessionCacheEngineAction,
          outcome: 'failure',
          reason: 'memory-cache-in-production'
        }
      },
      message
    )
  }

  logger.info(
    { event: { action: sessionCacheEngineAction } },
    'Using Catbox Memory session cache'
  )
  return new CatboxMemory()
}
