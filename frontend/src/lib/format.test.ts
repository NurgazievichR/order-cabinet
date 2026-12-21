import { describe, expect, it } from 'vitest'
import { formatMoney, plural } from './format'

// Intl использует неразрывные пробелы — нормализуем для сравнения.
const norm = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ')

describe('formatMoney', () => {
  it('целые рубли без копеек', () => {
    expect(norm(formatMoney(13_178_600))).toBe('131 786 ₽')
    expect(norm(formatMoney(203_800))).toBe('2 038 ₽')
  })
  it('копейки, если есть', () => {
    expect(norm(formatMoney(12_345))).toBe('123,45 ₽')
    expect(norm(formatMoney(12_340))).toBe('123,40 ₽')
  })
})

describe('plural', () => {
  const f: [string, string, string] = ['позиция', 'позиции', 'позиций']
  it.each([
    [1, 'позиция'],
    [2, 'позиции'],
    [5, 'позиций'],
    [11, 'позиций'],
    [21, 'позиция'],
    [22, 'позиции'],
  ])('%i → %s', (n, expected) => expect(plural(n, f)).toBe(expected))
})
