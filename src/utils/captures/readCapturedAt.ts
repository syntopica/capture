import { readTrimmedField } from './readTrimmedField'

/** The client's timestamp, or now. Cut to the width of `captured_at` rather
 * than refused: losing the capture would be worse. */
export const readCapturedAt = (record: Record<string, unknown>): string =>
  (readTrimmedField(record, 'captured_at') || new Date().toISOString()).slice(
    0,
    40,
  )
