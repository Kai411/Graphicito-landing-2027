/** Resolve a /public path against the app base URL, so it also works in the relative-path preview build. */
export function asset(path: string): string {
  const { baseURL, cdnURL } = useRuntimeConfig().app
  const base = cdnURL || baseURL || '/'
  return base.replace(/\/?$/, '/') + path.replace(/^\//, '')
}
