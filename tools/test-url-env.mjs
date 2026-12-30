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
