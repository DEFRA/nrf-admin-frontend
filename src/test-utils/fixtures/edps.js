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

/** A capacity the journey tests set, typed with commas as a person might */
export const raisedCapacity = { typed: '1,000,000', value: 1000000 }

/** A capacity that is not a whole number, and what the form says about it */
export const notAWholeNumber = {
  typed: 'lots',
  error: 'Capacity must be a whole number, like 15780'
}
