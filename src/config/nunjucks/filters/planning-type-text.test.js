import { planningTypeText } from './planning-type-text.js'
import { fullPlanningPermissionText } from '#/test-utils/fixtures/quotes.js'

describe('planningTypeText', () => {
  it.each([
    ['full-planning-permission', fullPlanningPermissionText],
    ['outline-planning-permission', 'Outline planning permission'],
    ['legacy-type', 'legacy-type'],
    [null, null]
  ])('shows %s as %s', (value, text) => {
    expect(planningTypeText(value)).toBe(text)
  })
})
