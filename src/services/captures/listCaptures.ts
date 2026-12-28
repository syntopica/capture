import { capturePool } from '@/db/capturePool'
import type { Capture } from '@/types/captures/Capture'
import type { CaptureRow } from '@/types/captures/CaptureRow'
import { sortByCapturedInstant } from '@/utils/captures/sortByCapturedInstant'
import { captureFromRow } from './captureFromRow'

/** The waiting captures, or the ones already taken, oldest first.
 *
 * Oldest first because the consumer marks each capture only after it has taken
 * it: a run that dies halfway leaves the remainder undrained and the next run
 * continues from the same end. Taking a URL twice is harmless - the URL index
 * dedupes it downstream - and losing one is not, which is why the mark follows
 * the handover rather than preceding it.
 *
 * Sorted here rather than in SQL: `captured_at` keeps each client's offset, so
 * string order is not time order.
 *
 * shortcut: reads every matching row before applying the limit; add an indexed
 * UTC column when the taken set grows to where that is felt. */
export const listCaptures = async (
  drained: boolean,
  limit: number,
): Promise<Capture[]> => {
  const [rows] = await capturePool().query<CaptureRow[]>(
    `SELECT capture_id, url, note, capture_source, captured_at, drained_at,
              state, state_at, clip_dir
       FROM captures WHERE (drained_at IS NOT NULL) = ?`,
    [drained],
  )
  return sortByCapturedInstant(rows.map(captureFromRow)).slice(0, limit)
}
