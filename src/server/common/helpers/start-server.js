import { enableAuditing } from '@defra/cdp-auditing'
import { createServer } from '../../server.js'
import { config } from '../../../config/config.js'

async function startServer() {
  enableAuditing(config.get('audit.isEnabled'))

  const server = await createServer()
  await server.start()

  server.logger.info(
    { event: { action: 'server-start' } },
    'Server started successfully'
  )
  server.logger.info(
    { event: { action: 'server-start' } },
    `Access your frontend on http://localhost:${config.get('port')}`
  )

  return server
}

export { startServer }
