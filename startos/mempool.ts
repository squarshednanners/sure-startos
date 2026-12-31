/**
 * Which Mempool Sure asks about Bitcoin addresses. Kept free of imports so
 * `tools/test-url-env.mjs` can run it directly.
 */

export type MempoolMode = 'auto' | 'custom' | 'public'

/** Sure appends paths like `/address/...`, so the address has to end in `/api`. */
export function normalizeMempoolUrl(input: string): string | null {
  const url = input.trim().replace(/\/+$/, '')
  if (!/^https?:\/\/[^/\s]/i.test(url)) return null
  return url.endsWith('/api') ? url : `${url}/api`
}

/**
 * A URL to use, `undefined` to leave Sure on the public mempool.space, or `null`
 * when lookups must fail rather than go there.
 */
export function mempoolUrl(o: {
  mode: MempoolMode
  custom: string | null
  /** This server's Mempool, when installed. */
  local: string | null
  /** Whether Sure has used this server's Mempool before. */
  used: boolean
}): string | null | undefined {
  if (o.mode === 'public') return undefined
  if (o.mode === 'custom') return o.custom
  if (o.local) return `${o.local}/api`
  return o.used ? null : undefined
}

export function mempoolEnv(
  url: string | null | undefined,
): Record<string, string> {
  if (url === undefined) return {}
  // Nothing listens on port 1.
  return { MEMPOOL_SPACE_URL: url ?? 'http://127.0.0.1:1/api' }
}

/**
 * What the Bitcoin Lookups action stores. Only choosing the public site lifts the
 * protection: that choice always restarts Sure, so it cannot be left switched off
 * under a running server.
 */
export function choicePatch(mode: MempoolMode, customUrl: string | null) {
  return {
    mempoolMode: mode,
    mempoolCustomUrl: customUrl,
    ...(mode === 'public' && { mempoolUsed: false }),
  }
}
