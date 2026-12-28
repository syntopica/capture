import { describe, expect, it } from 'vitest'
import { sortByCapturedInstant } from './sortByCapturedInstant'

describe('sortByCapturedInstant', () => {
  it('orders by instant across offsets, unreadable timestamps last', () => {
    const sorted = sortByCapturedInstant([
      { captureId: '1', capturedAt: 'not a time' },
      { captureId: '2', capturedAt: '2026-09-30T23:00:00Z' },
      { captureId: '4', capturedAt: '2026-10-01T00:30:00+02:00' },
      { captureId: '3', capturedAt: '2026-09-30T23:00:00Z' },
    ])
    expect(sorted.map((capture) => capture.captureId)).toStrictEqual([
      '4',
      '2',
      '3',
      '1',
    ])
  })
})
