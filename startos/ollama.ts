/**
 * Talking to Ollama. Kept free of imports so `tools/test-ollama.mjs` can run it
 * directly.
 */

/** Marks the copies this package makes. */
const prefix = 'sure-'

// Sure's tool definitions alone are about 14,000 tokens. Ollama's default
// context is smaller than that, and
// it can truncate without saying so. Its /v1 API cannot set this per request.
const contextLength = 32768

async function call(url: string, body?: object): Promise<any> {
  const response = await fetch(url, {
    ...(body && { method: 'POST', body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(60_000),
  })
  if (!response.ok) throw new Error(`Ollama answered ${response.status}`)
  return response.json()
}

/** The downloaded models, without the copies made here. */
export async function listModels(baseUrl: string): Promise<string[]> {
  const { models } = await call(`${baseUrl}/api/tags`)
  return models
    .map((m: { name: string }) => m.name)
    .filter((name: string) => !name.startsWith(prefix))
}

/**
 * Makes a copy of a model with a larger context. It shares the original's
 * weights, so it takes almost no space.
 */
export async function createSureModel(
  baseUrl: string,
  model: string,
): Promise<string> {
  const name = prefix + model.replace(/[^a-zA-Z0-9._-]+/g, '-')
  await call(`${baseUrl}/api/create`, {
    model: name,
    from: model,
    parameters: { num_ctx: contextLength },
    stream: false,
  })
  return name
}

/** Points Sure's AI features at that copy. */
export function aiEnv(
  baseUrl: string | null,
  model: string,
): Record<string, string> {
  return {
    // These override choices made in Sure that would send data elsewhere.
    ASSISTANT_TYPE: 'builtin',
    CATEGORIZATION_PROVIDER: 'llm',
    // Never fall back to a cloud provider chosen earlier.
    LLM_PROVIDER: 'openai',
    // With Ollama gone, fail rather than fall back to a saved cloud key.
    OPENAI_URI_BASE: `${baseUrl ?? 'http://127.0.0.1:1'}/v1`,
    // Ollama ignores it, but Sure requires one.
    OPENAI_ACCESS_TOKEN: 'ollama',
    OPENAI_MODEL: model,
    // Half of the model's context, leaving room for tools and the reply.
    LLM_CONTEXT_WINDOW: String(contextLength / 2),
    // Local models can be slow.
    OPENAI_REQUEST_TIMEOUT: '600',
    AI_RESPONSE_TIMEOUT: '1800',
  }
}
