import { capturePool } from '@/db/capturePool'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { recordCapture } from './recordCapture'

/** `listCaptures` is imported inside the test so a skipped suite does not load
 * it and charge its lines to the coverage ratchet. */
const configured = (process.env['DB_NAME'] ?? '') !== ''

describe.skipIf(!configured)('listCaptures against a real database', () => {
  const prefix = 'https://list-probe.invalid/'
  const clean = async () =>
    capturePool().execute('DELETE FROM captures WHERE normalized_url LIKE ?', [
      `${prefix}%`,
    ])

  beforeEach(clean)
  afterAll(async () => {
    await clean()
    await capturePool().end()
  })

  it('separates taken captures from waiting ones', async () => {
    const record = async (name: string) =>
      recordCapture({
        url: `${prefix}${name}`,
        note: null,
        captureSource: 'test',
        capturedAt: '2026-01-01T00:00:00Z',
      })
    const taken = await record('taken')
    const waiting = await record('waiting')
    const { markCaptureDrained } = await import('./markCaptureDrained')
    const { listCaptures } = await import('./listCaptures')
    await markCaptureDrained(taken.captureId)
    const idsOf = async (drained: boolean) =>
      (await listCaptures(drained, 200)).map((capture) => capture.captureId)

    expect(await idsOf(true)).toContain(taken.captureId)
    expect(await idsOf(true)).not.toContain(waiting.captureId)
    expect(await idsOf(false)).toContain(waiting.captureId)
    expect(await idsOf(false)).not.toContain(taken.captureId)
  })
})
