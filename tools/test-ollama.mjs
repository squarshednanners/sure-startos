// Run by tools/test-admin.sh against a real Ollama:
//   node --no-warnings tools/test-ollama.mjs <ollama url> <model>
import assert from 'node:assert/strict'
import { aiEnv, createSureModel, listModels } from '../startos/ollama.ts'

const [url, model] = process.argv.slice(2)

assert.ok((await listModels(url)).includes(model), 'the model is listed')
const name = await createSureModel(url, model)
// Its own copies are not offered as something to copy again.
assert.ok(!(await listModels(url)).includes(name), 'copies are hidden')

const show = await fetch(`${url}/api/show`, {
  method: 'POST',
  body: JSON.stringify({ model: name }),
}).then((r) => r.json())
console.log(`num_ctx=${show.parameters.match(/num_ctx\s+(\d+)/)?.[1]}`)

// What Sure is told; Ollama shares its network in the test.
for (const [k, v] of Object.entries(aiEnv('http://127.0.0.1:11434', name)))
  console.log(`env ${k}=${v}`)
