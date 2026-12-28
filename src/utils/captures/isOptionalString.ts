/** Whether an untrusted field is a string or was left out, `null` included. */
export const isOptionalString = (value: unknown): boolean =>
  value === undefined || value === null || typeof value === 'string'
