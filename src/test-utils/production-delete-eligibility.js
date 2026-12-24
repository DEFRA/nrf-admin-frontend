/**
 * Wraps the real config for a `vi.mock` of the config module so a test file
 * runs as the prod CDP environment with an approved delete-eligibility
 * address list — the quote fixtures' emails are approved, the ineligible
 * fixture's external address is not. In the mock factory, get the real
 * config from `importOriginal()`, dynamically import this module, and return
 * `productionDeleteEligibilityConfig(config)`.
 *
 * The lazy import keeps the factory free of outer references, which vitest
 * hoists above.
 *
 * @param {import('#/config/config.js').config} config - the real config
 * @returns {{ config: { get: (key: string) => unknown } }} config with prod environment + patterns overlaid
 */
export const productionDeleteEligibilityConfig = (config) => ({
  config: {
    get: (key) => {
      if (key === 'cdpEnvironment') {
        return 'prod'
      }
      if (key === 'quoteDelete.eligibleEmailPatterns') {
        return ['developer@housebuilder.com', 'another@developer.com']
      }
      return config.get(key)
    }
  }
})
