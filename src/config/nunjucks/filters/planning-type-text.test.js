import { planningTypeText } from './planning-type-text.js'

describe('planningTypeText', () => {
  it.each([
    ['full-planning-permission', 'Full planning permission'],
    ['outline-planning-permission', 'Outline planning permission'],
    ['legacy-type', 'legacy-type'],
    [null, null]
  ])('shows %s as %s', (value, text) => {
    expect(planningTypeText(value)).toBe(text)
  })
})
