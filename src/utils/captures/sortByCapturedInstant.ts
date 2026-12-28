import type { Capture } from '@/types/captures/Capture'
import { sortableInstant } from '@/utils/time/sortableInstant'

/** Oldest instant first, whatever offset each client sent; ties by id. */
export const sortByCapturedInstant = <
  TCapture extends Pick<Capture, 'captureId' | 'capturedAt'>,
>(
  captures: readonly TCapture[],
): TCapture[] =>
  captures.toSorted(
    (first, second) =>
      sortableInstant(first.capturedAt) - sortableInstant(second.capturedAt) ||
      first.captureId.localeCompare(second.captureId),
  )
