// Run with: node --no-warnings tools/test-url-env.mjs  (Node 22.18+)
import assert from 'node:assert/strict'
import { urlEnv } from '../startos/urlEnv.ts'

// Passkeys are checked against the browser's origin, port included.
assert.deepEqual(urlEnv('https://sure.local:49200'), {
  APP_DOMAIN: 'sure.local:49200',
  APP_PROTOCOL: 'https',
  WEBAUTHN_RP_ID: 'sure.local',
  WEBAUTHN_ALLOWED_ORIGINS: 'https://sure.local:49200',
})
// Browsers only offer passkeys over HTTPS.
assert.deepEqual(urlEnv('http://abc.onion'), {
  APP_DOMAIN: 'abc.onion',
  APP_PROTOCOL: 'http',
})
assert.deepEqual(urlEnv(null), {})
console.log('PASS url settings')

// ---- Local AI ----
const { aiEnv } = await import('../startos/ollama.ts')
// With Ollama gone, Sure must fail rather than fall back to a saved cloud key.
assert.equal(aiEnv(null, 'sure-m').OPENAI_URI_BASE, 'http://127.0.0.1:1/v1')
assert.equal(aiEnv(null, 'sure-m').OPENAI_ACCESS_TOKEN, 'ollama')
// These override choices in Sure that would send data elsewhere.
assert.equal(aiEnv('http://o', 'm').ASSISTANT_TYPE, 'builtin')
assert.equal(aiEnv('http://o', 'm').CATEGORIZATION_PROVIDER, 'llm')
console.log('PASS local AI settings')

// ---- Mempool ----
const { normalizeMempoolUrl, mempoolUrl, mempoolEnv } =
  await import('../startos/mempool.ts')
assert.equal(
  normalizeMempoolUrl(' http://10.0.0.5:8080/ '),
  'http://10.0.0.5:8080/api',
)
assert.equal(
  normalizeMempoolUrl('https://pool.example.com/api/'),
  'https://pool.example.com/api',
)
assert.equal(normalizeMempoolUrl('10.0.0.5:8080'), null)
assert.equal(normalizeMempoolUrl('ftp://x'), null)

const local = 'http://10.0.3.1:49000'
const pick = (o) =>
  mempoolUrl({ mode: 'auto', custom: null, local: null, used: false, ...o })
// undefined: leave Sure on the public mempool.space.
assert.equal(pick({}), undefined)
assert.equal(pick({ local }), `${local}/api`)
// Once this server's Mempool was used, never go back to the public one.
assert.equal(pick({ used: true }), null)
assert.equal(
  pick({ mode: 'custom', custom: 'http://m/api', local }),
  'http://m/api',
)
assert.equal(pick({ mode: 'custom' }), null)
assert.equal(pick({ mode: 'public', local, used: true }), undefined)

assert.deepEqual(mempoolEnv(undefined), {})
assert.deepEqual(mempoolEnv('http://m/api'), {
  MEMPOOL_SPACE_URL: 'http://m/api',
})
assert.deepEqual(mempoolEnv(null), {
  MEMPOOL_SPACE_URL: 'http://127.0.0.1:1/api',
})
console.log('PASS mempool settings')

// Only an explicit choice of the public site lifts the fallback protection.
// Resetting it on any other choice need not restart Sure, so it would stay off.
const { choicePatch } = await import('../startos/mempool.ts')
assert.deepEqual(choicePatch('auto', null), {
  mempoolMode: 'auto',
  mempoolCustomUrl: null,
})
assert.deepEqual(choicePatch('custom', 'http://m/api'), {
  mempoolMode: 'custom',
  mempoolCustomUrl: 'http://m/api',
})
assert.deepEqual(choicePatch('public', null), {
  mempoolMode: 'public',
  mempoolCustomUrl: null,
  mempoolUsed: false,
})
console.log('PASS mempool choices')
