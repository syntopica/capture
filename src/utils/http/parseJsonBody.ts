import type { ParsedInput } from '@/types/captures/ParsedInput'

/** An optional JSON request body. No body at all is `undefined`; anything else
 * must parse, so that a truncated body is refused instead of read as absent. */
export const parseJsonBody = (text: string): ParsedInput<unknown> => {
  if (text.trim() === '') return { input: undefined }
  try {
    return { input: JSON.parse(text) as unknown }
  } catch {
    return { error: 'body must be valid JSON' }
  }
}
