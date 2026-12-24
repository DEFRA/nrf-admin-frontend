import convict from 'convict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import convictFormatWithValidator from 'convict-format-with-validator'

const dirname = path.dirname(fileURLToPath(import.meta.url))

const fourHoursMs = 14400000
const oneWeekMs = 604800000

const isProduction = process.env.NODE_ENV === 'production'
const isTest = process.env.NODE_ENV === 'test'
const isDevelopment = process.env.NODE_ENV === 'development'

convict.addFormats(convictFormatWithValidator)

/**
 * Convict `format` validator that fails closed at startup when a secret
 * is unset in production. Allows empty values in dev/test so local stacks
 * without auth wired still boot.
 */
const requireInProduction = (envName) => (val) => {
  if (isProduction && !val) {
    throw new Error(`${envName} is required in production`)
  }
}

export const config = convict({
  disableAuth: {
    doc: 'Bypass OIDC authentication entirely — for local development only. Never set in production.',
    format: Boolean,
    default: false,
    env: 'DISABLE_AUTH'
  },
  serviceVersion: {
    doc: 'The service version, this variable is injected into your docker container in CDP environments',
    format: String,
    nullable: true,
    default: null,
    env: 'SERVICE_VERSION'
  },
  host: {
    doc: 'The IP address to bind',
    format: 'ipaddress',
    default: '0.0.0.0',
    env: 'HOST'
  },
  port: {
    doc: 'The port to bind.',
    format: 'port',
    default: 3000,
    env: 'PORT'
  },
  staticCacheTimeout: {
    doc: 'Static cache timeout in milliseconds',
    format: Number,
    default: oneWeekMs,
    env: 'STATIC_CACHE_TIMEOUT'
  },
  serviceName: {
    doc: 'Applications Service Name',
    format: String,
    default: 'Nature Restoration Fund Admin'
  },
  root: {
    doc: 'Project root',
    format: String,
    default: path.resolve(dirname, '../..')
  },
  assetPath: {
    doc: 'Asset path',
    format: String,
    default: '/public',
    env: 'ASSET_PATH'
  },
  isProduction: {
    doc: 'If this application running in the production environment',
    format: Boolean,
    default: isProduction
  },
  isDevelopment: {
    doc: 'If this application running in the development environment',
    format: Boolean,
    default: isDevelopment
  },
  isTest: {
    doc: 'If this application running in the test environment',
    format: Boolean,
    default: isTest
  },
  cdpEnvironment: {
    doc: 'The CDP environment the app is running in',
    format: [
      'local',
      'infra-dev',
      'management',
      'dev',
      'test',
      'perf-test',
      'ext-test',
      'prod'
    ],
    default: 'local',
    env: 'ENVIRONMENT'
  },
  log: {
    enabled: {
      doc: 'Is logging enabled',
      format: Boolean,
      default: process.env.NODE_ENV !== 'test',
      env: 'LOG_ENABLED'
    },
    level: {
      doc: 'Logging level',
      format: ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'],
      default: 'info',
      env: 'LOG_LEVEL'
    },
    format: {
      doc: 'Format to output logs in.',
      format: ['ecs', 'pino-pretty'],
      default: isProduction ? 'ecs' : 'pino-pretty',
      env: 'LOG_FORMAT'
    },
    redact: {
      doc: 'Log paths to redact',
      format: Array,
      default: isProduction
        ? ['req.headers.authorization', 'req.headers.cookie', 'res.headers']
        : [],
      env: 'LOG_REDACT'
    }
  },
  httpProxy: {
    doc: 'HTTP Proxy',
    format: String,
    nullable: true,
    default: null,
    env: 'HTTP_PROXY'
  },
  isSecureContextEnabled: {
    doc: 'Enable Secure Context',
    format: Boolean,
    default: isProduction,
    env: 'ENABLE_SECURE_CONTEXT'
  },
  session: {
    cache: {
      engine: {
        doc: 'backend cache is written to',
        format: ['redis', 'memory'],
        default: isProduction ? 'redis' : 'memory',
        env: 'SESSION_CACHE_ENGINE'
      },
      name: {
        doc: 'server side session cache name',
        format: String,
        default: 'session',
        env: 'SESSION_CACHE_NAME'
      },
      ttl: {
        doc: 'server side session cache ttl',
        format: Number,
        default: fourHoursMs,
        env: 'SESSION_CACHE_TTL'
      },
      segment: {
        doc: 'Isolate cached items within the cache partition',
        format: String,
        default: 'session',
        env: 'SERVER_CACHE_SEGMENT'
      }
    },
    cookie: {
      // Must differ from the public frontend's yar cookie name ('session'):
      // the two apps run on the same host in local/UAT (ports are ignored for
      // cookies), and with the same name each app's clearInvalid cookie
      // handling wipes the other's session cookie — losing in-progress public
      // quote journeys when admin is used in the same browser.
      name: {
        doc: 'Session cookie name',
        format: String,
        default: 'admin-session',
        env: 'SESSION_COOKIE_NAME'
      },
      ttl: {
        doc: 'Session cookie ttl',
        format: Number,
        default: fourHoursMs,
        env: 'SESSION_COOKIE_TTL'
      },
      password: {
        doc: 'session cookie password',
        format: String,
        default: 'the-password-must-be-at-least-32-characters-long',
        env: 'SESSION_COOKIE_PASSWORD',
        sensitive: true
      },
      secure: {
        doc: 'set secure flag on cookie',
        format: Boolean,
        default: isProduction,
        env: 'SESSION_COOKIE_SECURE'
      }
    }
  },
  redis: {
    host: {
      doc: 'Redis cache host',
      format: String,
      default: '127.0.0.1',
      env: 'REDIS_HOST'
    },
    username: {
      doc: 'Redis cache username',
      format: String,
      default: '',
      env: 'REDIS_USERNAME'
    },
    password: {
      doc: 'Redis cache password',
      format: '*',
      default: '',
      sensitive: true,
      env: 'REDIS_PASSWORD'
    },
    keyPrefix: {
      doc: 'Redis cache key prefix name used to isolate the cached results across multiple clients',
      format: String,
      default: 'nrf-admin-frontend:',
      env: 'REDIS_KEY_PREFIX'
    },
    useSingleInstanceCache: {
      doc: 'Connect to a single instance of redis instead of a cluster.',
      format: Boolean,
      default: !isProduction,
      env: 'USE_SINGLE_INSTANCE_CACHE'
    },
    useTLS: {
      doc: 'Connect to redis using TLS',
      format: Boolean,
      default: isProduction,
      env: 'REDIS_TLS'
    }
  },
  nunjucks: {
    watch: {
      doc: 'Reload templates when they are changed.',
      format: Boolean,
      default: isDevelopment
    },
    noCache: {
      doc: 'Use a cache and recompile templates each time',
      format: Boolean,
      default: isDevelopment
    }
  },
  tracing: {
    header: {
      doc: 'Which header to track',
      format: String,
      default: 'x-cdp-request-id',
      env: 'TRACING_HEADER'
    }
  },
  backend: {
    apiUrl: {
      doc: 'Endpoint for the NRF backend API service',
      format: String,
      default: 'http://localhost:4001',
      env: 'NRF_BACKEND_API_URL'
    },
    apiKey: {
      doc: 'Service-to-service x-api-key value sent on outbound calls to the backend',
      format: requireInProduction('BACKEND_API_KEY'),
      default: '',
      sensitive: true,
      env: 'BACKEND_API_KEY'
    }
  },
  quoteDelete: {
    eligibleEmailPatterns: {
      doc: 'Comma-separated email addresses or @domain suffixes whose quotes may be deleted when cdpEnvironment is prod (from cdp-app-config). An empty list in prod disables deletion entirely; other environments ignore it. This rule is enforced by this app; the backend has its own for quotes with a commitment certificate',
      format: Array,
      default: [],
      env: 'QUOTE_DELETE_ELIGIBLE_EMAIL_PATTERNS'
    }
  },
  certificateAccess: {
    allowedEmails: {
      doc: 'Comma-separated email addresses or @domain suffixes that may be given commitment certificate access (from cdp-app-config)',
      format: Array,
      default: [
        '@defra.gov.uk',
        '@defra.onmicrosoft.com',
        '@naturalengland.org.uk'
      ],
      env: 'CERTIFICATE_ACCESS_ALLOWED_EMAILS'
    }
  },
  frontend: {
    apiUrl: {
      doc: 'Base URL for the NRF frontend service',
      format: String,
      default: 'http://localhost:3000',
      env: 'NRF_FRONTEND_API_URL'
    },
    publicUrl: {
      doc: 'Public base URL of the NRF frontend, used for links opened in a browser',
      format: String,
      default: 'http://localhost:3000',
      env: 'NRF_FRONTEND_PUBLIC_URL'
    },
    apiKey: {
      doc: 'Service-to-service x-api-key sent to the frontend /admin/* endpoints',
      format: requireInProduction('FRONTEND_API_KEY'),
      default: '',
      sensitive: true,
      env: 'FRONTEND_API_KEY'
    }
  },
  impactAssessor: {
    apiUrl: {
      doc: 'Base URL for the NRF impact-assessor service',
      format: String,
      default: 'http://localhost:8085',
      env: 'NRF_IMPACT_ASSESSOR_API_URL'
    },
    dataSyncToken: {
      doc: 'x-data-sync-token sent to the impact-assessor /admin/data-sync endpoints',
      format: requireInProduction('DATA_SYNC_TOKEN'),
      default: '',
      sensitive: true,
      env: 'DATA_SYNC_TOKEN'
    },
    apiKey: {
      doc: 'Service-to-service x-api-key sent to the impact-assessor /base-prices endpoints',
      format: requireInProduction('IMPACT_ASSESSOR_API_KEY'),
      default: '',
      sensitive: true,
      env: 'IMPACT_ASSESSOR_API_KEY'
    }
  },
  api: {
    bearerToken: {
      doc: 'Bearer token required to call /api/uploads/* endpoints (temporary auth scheme)',
      format: String,
      default: '',
      env: 'UPLOAD_API_BEARER_TOKEN',
      sensitive: true
    }
  },
  cdpUploader: {
    url: {
      doc: 'Explicit CDP Uploader base URL (overrides environment-derived URL)',
      format: String,
      default: '',
      env: 'CDP_UPLOADER_URL'
    },
    s3Bucket: {
      doc: 'Destination S3 bucket for uploads (server-enforced)',
      format: String,
      default: '',
      env: 'CDP_UPLOADER_S3_BUCKET'
    },
    s3PathPrefix: {
      doc: 'Path prefix inside the bucket (prepended to any client-supplied subpath)',
      format: String,
      default: '',
      env: 'CDP_UPLOADER_S3_PATH_PREFIX'
    },
    maxFileSize: {
      doc: 'Maximum allowed upload size in bytes',
      format: Number,
      default: 104857600,
      env: 'CDP_UPLOADER_MAX_FILE_SIZE'
    }
  },
  aws: {
    region: {
      doc: 'AWS region for S3 access',
      format: String,
      default: 'eu-west-2',
      env: 'AWS_REGION'
    },
    s3Endpoint: {
      doc: 'Custom S3 endpoint for local emulators such as floci or localstack (port 4566); empty uses real AWS',
      format: String,
      default: '',
      env: 'AWS_S3_ENDPOINT'
    }
  },

  audit: {
    isEnabled: {
      doc: 'Enable audit logging',
      format: Boolean,
      default: !isTest,
      env: 'AUDIT_ENABLED'
    }
  },
  auth: {
    federatedCredentials: {
      identityPoolId: {
        doc: 'Azure Federated Credential Pool ID',
        format: requireInProduction('AZURE_IDENTITY_POOL_ID'),
        env: 'AZURE_IDENTITY_POOL_ID',
        default: ''
      },
      enableMocking: {
        doc: 'Turns on OIDC mock support',
        format: Boolean,
        default: !isProduction,
        env: 'AZURE_CREDENTIALS_ENABLE_MOCKING'
      }
    },
    oidc: {
      clientId: {
        doc: 'OIDC client ID',
        format: String,
        env: 'AZURE_CLIENT_ID',
        default: '26372ac9-d8f0-4da9-a17e-938eb3161d8e'
      },
      discoveryUri: {
        doc: 'URL for OIDC discovery document. Defaults to the stub',
        format: String,
        env: 'OIDC_WELL_KNOWN_CONFIGURATION_URL',
        default: `http://cdp.127.0.0.1.sslip.io:3939/6f504113-6b64-43f2-ade9-242e05780007/v2.0/.well-known/openid-configuration`
      },
      useHttp: {
        doc: 'Boolean flag to allow insecure HTTP requests for discovery',
        format: Boolean,
        env: 'OIDC_ALLOW_INSECURE_HTTP',
        default: !isProduction
      },
      loginCallbackUri: {
        doc: 'Redirect URI after OIDC login',
        format: String,
        env: 'OIDC_LOGIN_CALLBACK_URI',
        default: '/auth/callback'
      },
      externalBaseUrl: {
        doc: 'Base URL used to construct absolute callback URLs',
        format: String,
        env: 'APP_BASE_URL',
        default: 'http://localhost:3002'
      },
      responseMode: {
        doc: 'OIDC response mode controlling how the auth response is returned to the redirect URI',
        format: ['query', 'form_post', 'fragment'],
        env: 'OIDC_RESPONSE_MODE',
        default: isProduction ? 'form_post' : 'query'
      }
    },
    cookieOptions: {
      password: {
        doc: 'oidc cookie password',
        format: '*',
        default: 'beepBoopBeepDevelopmentOnlyBeepBoop',
        sensitive: true,
        env: 'SESSION_COOKIE_PASSWORD'
      },
      isSecure: {
        doc: 'Session cookie isSecure flag',
        format: Boolean,
        default: isProduction,
        env: 'OIDC_COOKIE_IS_SECURE'
      },
      isSameSite: {
        doc: 'oidc cookie sameSite',
        format: ['Strict', 'Lax', 'None'],
        default: isProduction ? 'None' : 'Lax',
        env: 'OIDC_SAME_SITE'
      }
    },
    teamAdminEmails: {
      doc: 'Team admin emails',
      format: Array,
      default: [],
      env: 'ENTRA_ID_TEAM_ADMIN_EMAILS'
    }
  }
})

config.validate({ allowed: 'strict' })

if (config.get('isProduction')) {
  if (!config.get('api.bearerToken')) {
    throw new Error('UPLOAD_API_BEARER_TOKEN must be set in production')
  }
  if (!config.get('cdpUploader.url')) {
    throw new Error('CDP_UPLOADER_URL must be set in production')
  }
  if (!config.get('cdpUploader.s3Bucket')) {
    throw new Error('CDP_UPLOADER_S3_BUCKET must be set in production')
  }
}
