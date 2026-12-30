import { T } from '@start9labs/start-sdk'
import { apiHostId, port } from 'ollama-startos/startos/utils'
import { sdk } from './sdk'

/**
 * Where the Ollama service answers over StartOS's internal network, or null
 * when it is not installed.
 */
export async function ollamaUrl(
  effects: T.Effects,
  mode: 'const' | 'once',
): Promise<string | null> {
  const address = await sdk.host
    .getBridgeAddress(effects, {
      packageId: 'ollama',
      hostId: apiHostId,
      internalPort: port,
      ssl: false,
    })
    [mode]()
  if (address === null) return null
  const externalPort = address.slice(address.lastIndexOf(':') + 1)
  return `http://${await sdk.getOsIp(effects)}:${externalPort}`
}
