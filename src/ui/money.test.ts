import { describe, expect, it } from 'vitest'
import { formatMoney } from './money'

describe('formatMoney', () => {
  it('formats whole dollar amounts with commas', () => {
    expect(formatMoney(0)).toBe('$0')
    expect(formatMoney(440)).toBe('$440')
    expect(formatMoney(1234)).toBe('$1,234')
    expect(formatMoney(28460)).toBe('$28,460')
  })

  it('rounds fractional amounts and preserves negative sign', () => {
    expect(formatMoney(1234.6)).toBe('$1,235')
    expect(formatMoney(-250)).toBe('-$250')
  })
})
