/** Whether the path alone names the page, so that nothing in the query does:
 * Medium, X and `youtu.be` hosts, Medium's twelve-digit post ids on custom
 * domains, and Substack's `/p/` posts. The twin of `PATH_IS_IDENTITY_HOST` and
 * `PATH_IS_IDENTITY` in `tools/capture/identity_query.py` in clips. */
export const pathIsIdentity = (host: string, path: string): boolean =>
  /^(?:(?:.*\.)?(?:medium|x|twitter)\.com|youtu\.be)$/u.test(host) ||
  /^(?:.*-[\da-f]{12}|\/p\/[^/]+)$/u.test(path)
