import { expect, test } from 'vitest'
import { skyAtHour, sunTimes } from './skyClock.js'

const LATE_DECEMBER = 362
const LATE_JUNE = 172

test('winter days are short and summer days are long', () => {
  const winter = sunTimes(LATE_DECEMBER)
  expect(winter.sunrise).toBeCloseTo(7.4, 0)
  expect(winter.sunset).toBeCloseTo(16.6, 0)
  const summer = sunTimes(LATE_JUNE, { summerTime: true })
  expect(summer.sunset).toBeGreaterThan(20)
  expect(sunTimes(LATE_DECEMBER, { south: true }).sunset).toBeGreaterThan(19)
})

test('the sky follows the clock', () => {
  const at = (hour) => skyAtHour(hour, { sunrise: 7, sunset: 17 })
  expect([3, 7, 12, 16.7, 20].map((h) => at(h).sky)).toEqual(['night', 'sunset', 'day', 'sunset', 'night'])
  expect(at(12).light).toEqual({ body: 'sun', across: 0.5 })
  expect(at(0).light).toEqual({ body: 'moon', across: 0.5 })
})

test('the sky changes gradually, including across midnight', () => {
  const at = (minute) => skyAtHour((minute % 1440) / 60, { sunrise: 7, sunset: 17 })
  for (let m = 0; m < 1440; m++) {
    const [a, b] = [at(m), at(m + 1)]
    expect(Math.abs(a.sunsetOpacity - b.sunsetOpacity)).toBeLessThan(0.06)
    expect(Math.abs(a.nightOpacity - b.nightOpacity)).toBeLessThan(0.06)
    if (a.light.body === b.light.body) expect(b.light.across).toBeGreaterThan(a.light.across)
  }
})
