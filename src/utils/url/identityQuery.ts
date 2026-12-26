import { IDENTITY_QUERY_PARAMS } from './identityQueryParams'
import { isTrackingParameter } from './isTrackingParameter'
import { pathIsIdentity } from './pathIsIdentity'

/** The part of an address's query that says which page it is, `?` included, or
 * nothing.
 *
 * A port of `tools/capture/identity_query.py` in clips. It reads the address as
 * text instead of through `URL`, which would re-encode the values: they are
 * kept as written, and sorted so that parameter order does not matter. */
export const identityQuery = (url: string): string => {
  const [address = ''] = url.trim().split('#')
  const queryStart = address.indexOf('?')
  if (queryStart === -1) return ''
  const [, host = '', path = ''] =
    /^[a-z][a-z\d+.-]*:\/\/([^/]*)(\/.*)?$/iu.exec(
      address.slice(0, queryStart),
    ) ?? []
  const only = IDENTITY_QUERY_PARAMS[host.toLowerCase()]
  if (
    only === undefined &&
    pathIsIdentity(host.toLowerCase(), path.replace(/\/$/u, ''))
  ) {
    return ''
  }
  const kept = address
    .slice(queryStart + 1)
    .split('&')
    .filter((pair) => {
      const [name = ''] = pair.split('=')
      return only === undefined
        ? name !== '' && !isTrackingParameter(name)
        : only.includes(name)
    })
    .toSorted((left, right) => (left < right ? -1 : 1))
  return kept.length === 0 ? '' : `?${kept.join('&')}`
}
