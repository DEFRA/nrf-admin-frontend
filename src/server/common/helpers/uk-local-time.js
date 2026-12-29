const MS_PER_MINUTE = 60_000
const MINUTES_PER_HOUR = 60
// The service style abbreviates September to "Sep"
const MONTH_ABBREVIATIONS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
]

const MARCH = 2
const OCTOBER = 9
const SUNDAY = 0
const DAYS_PER_WEEK = 7
const CLOCK_CHANGE_HOUR_UTC = 1

/**
 * @param {number} year
 * @param {number} month 0 to 11
 * @returns {number} the instant the clocks change that month, at 01:00 UTC on its last Sunday
 */
const clockChange = (year, month) => {
  const lastDay = new Date(Date.UTC(year, month + 1, 0))
  const daysSinceSunday =
    (lastDay.getUTCDay() - SUNDAY + DAYS_PER_WEEK) % DAYS_PER_WEEK
  return Date.UTC(
    year,
    month,
    lastDay.getUTCDate() - daysSinceSunday,
    CLOCK_CHANGE_HOUR_UTC
  )
}

/**
 * British Summer Time, an hour ahead of UTC, runs from 01:00 UTC on the last
 * Sunday in March to 01:00 UTC on the last Sunday in October.
 * @param {Date} date
 * @returns {number} the UK's offset from UTC at that instant, in minutes
 */
const ukOffsetMinutes = (date) => {
  const year = date.getUTCFullYear()
  const ms = date.getTime()
  const isSummerTime =
    ms >= clockChange(year, MARCH) && ms < clockChange(year, OCTOBER)
  return isSummerTime ? MINUTES_PER_HOUR : 0
}

/**
 * @typedef {object} LocalDateTime
 * @property {number} year
 * @property {number} month 1 to 12
 * @property {number} day
 * @property {number} hour 0 to 23
 * @property {number} minute
 */

/**
 * @param {Date} date
 * @returns {LocalDateTime} the date and time on a UK wall clock
 */
const toUkLocal = (date) => {
  const wallClock = new Date(
    date.getTime() + ukOffsetMinutes(date) * MS_PER_MINUTE
  )
  return {
    year: wallClock.getUTCFullYear(),
    month: wallClock.getUTCMonth() + 1,
    day: wallClock.getUTCDate(),
    hour: wallClock.getUTCHours(),
    minute: wallClock.getUTCMinutes()
  }
}

/**
 * @param {string | Date} value A UTC instant
 * @returns {LocalDateTime}
 */
export const utcToUkLocal = (value) => toUkLocal(new Date(value))

/**
 * Converts a UK wall clock time to the UTC instant it names.
 * Returns null for a time that doesn't exist (skipped at the spring clock
 * change). A time repeated at the autumn clock change is the first occurrence.
 *
 * @param {LocalDateTime} local
 * @returns {Date | null}
 */
export function ukLocalToUtc(local) {
  const { year, month, day, hour, minute } = local
  const wallClockAsUtc = Date.UTC(year, month - 1, day, hour, minute)
  // The UK is UTC+0 or UTC+1, so the instant is one of two candidates, earliest first
  const candidates = [
    wallClockAsUtc - MINUTES_PER_HOUR * MS_PER_MINUTE,
    wallClockAsUtc
  ]
  const match = candidates.find((ms) => {
    const ukTime = toUkLocal(new Date(ms))
    return (
      ukTime.year === year &&
      ukTime.month === month &&
      ukTime.day === day &&
      ukTime.hour === hour &&
      ukTime.minute === minute
    )
  })
  return match === undefined ? null : new Date(match)
}

/**
 * @param {string | Date | null | undefined} value A UTC instant
 * @returns {string} e.g. "8 Sep 2026 at 08:35", in UK local time, or "–" when there is no valid date
 */
export function formatUkDateTime(value) {
  if (!value || Number.isNaN(new Date(value).getTime())) {
    return '–'
  }
  const { year, month, day, hour, minute } = utcToUkLocal(value)
  const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
  return `${day} ${MONTH_ABBREVIATIONS[month - 1]} ${year} at ${time}`
}
