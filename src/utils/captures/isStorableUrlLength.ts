import { normalizeUrl } from '@/utils/url/normalizeUrl'
import { MAX_NORMALIZED_URL_LENGTH } from './maxNormalizedUrlLength'
import { MAX_URL_BYTES } from './maxUrlBytes'

/** Whether both the URL and its key fit their columns. MySQL counts the key in
 * code points, not UTF-16 units. */
export const isStorableUrlLength = (url: string): boolean =>
  Buffer.byteLength(url) <= MAX_URL_BYTES &&
  Array.from(normalizeUrl(url)).length <= MAX_NORMALIZED_URL_LENGTH
