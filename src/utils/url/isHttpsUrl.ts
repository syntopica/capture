/** Whether a string is a well-formed `https` URL.
 *
 * `https` only, and the restriction is not about this service's own safety - it
 * never fetches anything, so there is nothing here to attack through a scheme.
 * It is about what lands in the store: a client will one
 * day fetch these, and a `file:` or `data:` URL that was accepted here is a
 * problem handed downstream to code that has no reason to expect one. Refusing
 * at the only boundary that sees the user is cheaper than validating in every
 * reader.
 *
 * Whitespace and control characters are refused first, because `new URL`
 * silently drops line breaks and encodes spaces. */
export const isHttpsUrl = (value: string): boolean => {
  if (/[\s\p{Cc}]/u.test(value)) return false
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}
