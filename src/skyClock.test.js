import { expect, test } from 'vitest'
import { hourFor, hoursBetween, skyAtHour, sunTimes } from './skyClock.js'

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
  expect(at(12).sun).toBeCloseTo(0.5)
  expect(at(0).moon).toBeCloseTo(0.5)
})

test('the sun and moon are never up together, and each rises at 0 and sets at 1', () => {
  const at = (hour) => skyAtHour(hour, { sunrise: 7, sunset: 17 })
  const up = (n) => n > 0 && n < 1
  for (let h = 0.05; h < 24; h += 0.1) expect(up(at(h).sun)).not.toBe(up(at(h).moon))
  expect([at(7).sun, at(17).sun, at(17).moon, at(7).moon].map((n) => n.toFixed(3))).toEqual([
    '0.000', '1.000', '0.000', '1.000',
  ])
})

test('the sky changes gradually, including across midnight', () => {
  const at = (minute) => skyAtHour((minute % 1440) / 60, { sunrise: 7, sunset: 17 })
  for (let m = 0; m < 1440; m++) {
    const [a, b] = [at(m), at(m + 1)]
    expect(Math.abs(a.sunsetOpacity - b.sunsetOpacity)).toBeLessThan(0.06)
    expect(Math.abs(a.nightOpacity - b.nightOpacity)).toBeLessThan(0.06)
  }
})

test('switching skies moves time the natural way, in winter and summer', () => {
  for (const times of [{ sunrise: 7.4, sunset: 16.6 }, { sunrise: 5.6, sunset: 20.4 }]) {
    const hour = (sky) => hourFor(sky, new Date(), times)
    for (const sky of ['day', 'sunset', 'night']) expect(skyAtHour(hour(sky), times).sky).toBe(sky)
    const forward = (from, to) => hoursBetween(hour(from), hour(to)) > 0
    expect([forward('day', 'sunset'), forward('sunset', 'night'), forward('night', 'day'), forward('day', 'night')]).toEqual([true, true, true, true])
    expect([forward('sunset', 'day'), forward('night', 'sunset')]).toEqual([false, false])
  }
})
