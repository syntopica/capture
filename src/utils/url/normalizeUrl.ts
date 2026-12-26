import { identityQuery } from './identityQuery'

/** The article's identity: host plus path, plus what is left of the query once
 * the tracking is removed.
 *
 * This is a deliberate port of `tools/capture/capture_url_index_normalize.py`
 * in the clips repository, and it must stay byte-identical to it. The two read
 * the same question - "do we already have this?" - from two stores, and an
 * index answering a different question than the one it was built from is worse
 * than no index at all.
 *
 * Note what the base means and keep it: the whole string is lowercased, path
 * included, not just the host. It loses case in paths that are technically
 * case-sensitive, and it is what the rows already in the URL index were keyed
 * with. Matching the existing behaviour beats being more correct alone.
 *
 * A kept query value is **not** lowercased: YouTube video ids are
 * case-sensitive. Until 2026-12-26 the query was dropped outside YouTube, which
 * made `item?id=1` and `item?id=2` one page. */
export const normalizeUrl = (url: string): string => {
  const [withoutQuery = ''] = url.split('?')
  const [base = ''] = withoutQuery.split('#')
  return base.replace(/\/+$/u, '').toLowerCase() + identityQuery(url)
}
