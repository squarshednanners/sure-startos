/**
 * Sure's settings for the address it is reached at. Kept free of imports so
 * `tools/test-url-env.mjs` can run it directly.
 */
export function urlEnv(url: string | null): Record<string, string> {
  if (!url) return {}
  const { host, hostname, origin, protocol } = new URL(url)

  return {
    APP_DOMAIN: host,
    APP_PROTOCOL: protocol.replace(':', ''),
    // Sure would otherwise assume passkeys come from port 443. Browsers only
    // offer them over HTTPS.
    ...(protocol === 'https:' && {
      WEBAUTHN_RP_ID: hostname,
      WEBAUTHN_ALLOWED_ORIGINS: origin,
    }),
  }
}
