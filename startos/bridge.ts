import { T } from '@start9labs/start-sdk'
import { sdk } from './sdk'

/**
 * Where another service answers over StartOS's internal network, or null when it
 * is not installed.
 */
export async function bridgeUrl(
  effects: T.Effects,
  target: { packageId: string; hostId: string; internalPort: number },
  mode: 'const' | 'once',
): Promise<string | null> {
  const address = await sdk.host
    .getBridgeAddress(effects, { ...target, ssl: false })
    [mode]()
  if (address === null) return null
  const externalPort = address.slice(address.lastIndexOf(':') + 1)
  return `http://${await sdk.getOsIp(effects)}:${externalPort}`
}
