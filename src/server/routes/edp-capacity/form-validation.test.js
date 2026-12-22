import { maxInteger } from '@defra/nrf-library'

import {
  notAWholeNumber,
  raisedCapacity,
  testEdp,
  testEdpCapacityText
} from '#/test-utils/fixtures/edps.js'
import { validateCapacity } from './form-validation.js'

const wholeNumberError = notAWholeNumber.error
const rangeError = `Capacity must be between 1 and ${maxInteger.toLocaleString('en-GB')}`

describe('validateCapacity', () => {
  it.each([
    [String(testEdp.capacity), testEdp.capacity],
    [raisedCapacity.typed, raisedCapacity.value],
    [' 42 ', 42],
    [testEdpCapacityText, testEdp.capacity],
    [String(maxInteger), maxInteger]
  ])('accepts %j', (raw, value) => {
    expect(validateCapacity(raw)).toEqual({ value })
  })

  it.each([
    ['', 'Enter the capacity'],
    ['   ', 'Enter the capacity'],
    ['1.5', wholeNumberError],
    ['1,5', wholeNumberError],
    ['1,,00', wholeNumberError],
    ['1000,000', wholeNumberError],
    [',100', wholeNumberError],
    ['-1', wholeNumberError],
    [notAWholeNumber.typed, wholeNumberError],
    ['0', rangeError],
    [String(maxInteger + 1), rangeError]
  ])('rejects %j', (raw, error) => {
    expect(validateCapacity(raw)).toEqual({ error })
  })
})
