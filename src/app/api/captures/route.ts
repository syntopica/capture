import { authorizeRequest } from '@/services/auth/authorizeRequest'
import { listCaptures } from '@/services/captures/listCaptures'
import { DRAIN_PAGE_LIMIT } from '@/utils/captures/drainPageLimit'
import { jsonError } from '@/utils/http/jsonError'
import { jsonOk } from '@/utils/http/jsonOk'

/** What the drain reads. `?drained=false` is the default and hands work to the
 * consumer on the Mac; `?drained=true` lists what was already taken. */
export const GET = async (request: Request): Promise<Response> => {
  if (!(await authorizeRequest(request)))
    return jsonError('UNAUTHORIZED', 'invalid capture token', 401)
  const query = new URL(request.url).searchParams
  const requested = Number(query.get('limit') ?? DRAIN_PAGE_LIMIT)
  const limit =
    Number.isInteger(requested) && requested > 0
      ? Math.min(requested, DRAIN_PAGE_LIMIT)
      : DRAIN_PAGE_LIMIT
  const captures = await listCaptures(query.get('drained') === 'true', limit)
  return jsonOk(
    captures.map((capture) => ({
      capture_id: capture.captureId,
      url: capture.url,
      note: capture.note,
      capture_source: capture.captureSource,
      captured_at: capture.capturedAt,
    })),
  )
}
