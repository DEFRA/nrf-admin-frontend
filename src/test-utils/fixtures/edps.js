import { edpName } from './base-prices.js'

export const testEdp = {
  id: 1,
  name: edpName,
  startDate: '2026-01-01',
  capacity: 15780
}

export const secondEdp = {
  id: 2,
  name: 'Second test EDP',
  startDate: '2026-06-01',
  capacity: 500
}

/** The EDPs' original capacities as the admin pages show them */
export const testEdpCapacityText = '15,780'
export const secondEdpCapacityText = '500'

/** The units held in the first test EDP, and what they leave of its capacity */
export const heldUnits = 15000
export const remainingUnits = 780

/** An id no EDP has */
export const unknownEdpId = 99

export const edpsNotLoaded =
  'The EDPs could not be loaded. Check the logs for details.'
export const remainingNotLoaded =
  'The remaining capacity could not be loaded. Check the logs for details.'

/** A capacity the journey tests set, typed with commas as a person might */
export const raisedCapacity = { typed: '1,000,000', value: 1000000 }

/** A capacity that is not a whole number, and what the form says about it */
export const notAWholeNumber = {
  typed: 'lots',
  error: 'Capacity must be a whole number, like 15780'
}
