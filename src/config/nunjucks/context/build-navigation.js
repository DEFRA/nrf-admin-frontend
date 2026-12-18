import { config } from '#/config/config.js'

const sections = [
  { text: 'Quotes', href: '/', pathPrefixes: ['/quote'] },
  { text: 'Base prices', href: '/base-prices', pathPrefixes: ['/base-prices'] },
  {
    text: 'Inflation index',
    href: '/inflation-index',
    pathPrefixes: ['/inflation-index']
  },
  {
    text: 'Map tile cache',
    href: '/map-tile-cache',
    pathPrefixes: ['/map-tile-cache']
  },
  {
    text: 'Certificate access',
    href: '/certificate-access',
    pathPrefixes: ['/certificate-access']
  },
  {
    text: 'Private beta users',
    href: '/private-beta-users',
    pathPrefixes: ['/private-beta-users']
  },
  {
    text: 'SSCL file exchange',
    href: '/sscl-file-exchange',
    pathPrefixes: ['/sscl-file-exchange']
  },
  {
    text: 'EDP capacity',
    href: '/edp-capacity',
    pathPrefixes: ['/edp-capacity'],
    isTestingOnly: true
  }
]

/**
 * @param {{ section: { href: string, pathPrefixes: string[] }, path: string }} params
 */
const isActive = ({ section, path }) =>
  path === section.href ||
  section.pathPrefixes.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  )

export function buildNavigation(request) {
  const isAuthenticated = request.auth?.isAuthenticated

  if (isAuthenticated) {
    const path = request.path ?? ''
    const isProduction = config.get('cdpEnvironment') === 'prod'
    return [
      ...sections
        .filter((section) => !(isProduction && section.isTestingOnly))
        .map((section) => ({
          text: section.text,
          href: section.href,
          active: isActive({ section, path })
        })),
      {
        text: 'Sign out',
        href: '/sign-out'
      }
    ]
  }
  return []
}
