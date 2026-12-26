/** Hosts where the query carries the page's identity, and which parameters
 * carry it.
 *
 * On these hosts only the listed parameters are kept; elsewhere `identityQuery`
 * keeps everything that is not tracking. Dropping the whole query on
 * `youtube.com/watch` erased the video: every watch URL keyed as
 * `https://www.youtube.com/watch`, so the second video captured is answered as
 * a duplicate of the first. Found 2026-08-04, when a citation backfill posted
 * `watch?v=zmrPY6S1FwY` and this service replied `already_captured` pointing at
 * an unrelated clip from a week earlier.
 *
 * `youtu.be` is absent on purpose - it carries the id in the path, which
 * `pathIsIdentity` covers.
 *
 * This table is the twin of `IDENTITY_QUERY_PARAMS` in
 * `tools/capture/identity_query.py` in clips and must stay in step with it, for the
 * same reason the two `normalize` implementations do. */
export const IDENTITY_QUERY_PARAMS: Readonly<
  Record<string, readonly string[]>
> = {
  'youtube.com': ['v'],
  'www.youtube.com': ['v'],
  'm.youtube.com': ['v'],
}
