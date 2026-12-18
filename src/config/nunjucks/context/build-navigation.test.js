import { buildNavigation } from './build-navigation.js'

function mockRequest(options) {
  return { ...options }
}

const signedIn = { isAuthenticated: true }

describe('#buildNavigation', () => {
  it('Should provide expected navigation details', () => {
    expect(
      buildNavigation(mockRequest({ path: '/non-existent-path' }))
    ).toEqual([])
  })

  it('Should show the sections and sign-out when authenticated', () => {
    expect(
      buildNavigation(mockRequest({ path: '/', auth: signedIn })).map(
        ({ text, href }) => ({ text, href })
      )
    ).toEqual([
      { text: 'Quotes', href: '/' },
      { text: 'Base prices', href: '/base-prices' },
      { text: 'Inflation index', href: '/inflation-index' },
      { text: 'Map tile cache', href: '/map-tile-cache' },
      { text: 'Certificate access', href: '/certificate-access' },
      { text: 'Private beta users', href: '/private-beta-users' },
      { text: 'SSCL file exchange', href: '/sscl-file-exchange' },
      { text: 'Sign out', href: '/sign-out' }
    ])
  })

  it.each([
    ['/', 'Quotes'],
    ['/quote/NRL-000001', 'Quotes'],
    ['/quotes/delete', undefined],
    ['/map-tile-cache', 'Map tile cache'],
    ['/private-beta-users', 'Private beta users'],
    ['/private-beta-users/8/remove', 'Private beta users'],
    ['/sscl-file-exchange', 'SSCL file exchange'],
    ['/sscl-file-exchange/test-file', 'SSCL file exchange'],
    ['/base-prices', 'Base prices'],
    ['/base-prices/12/change', 'Base prices'],
    ['/inflation-index', 'Inflation index'],
    ['/inflation-index/an-id/delete', 'Inflation index'],
    ['/about', undefined]
  ])('Should mark the section for %s as active', (path, activeText) => {
    const active = buildNavigation(mockRequest({ path, auth: signedIn }))
      .filter((item) => item.active)
      .map((item) => item.text)

    expect(active).toEqual(activeText ? [activeText] : [])
  })
})
