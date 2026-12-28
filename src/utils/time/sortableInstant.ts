/** A client timestamp as a number to sort by. One that does not parse sorts
 * after every one that does. */
export const sortableInstant = (timestamp: string): number => {
  const instant = Date.parse(timestamp)
  return Number.isNaN(instant) ? Number.MAX_SAFE_INTEGER : instant
}
