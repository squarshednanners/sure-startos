import { T } from '@start9labs/start-sdk'
import { apiHostId, port } from 'ollama-startos/startos/utils'
import { bridgeUrl } from './bridge'

export const ollamaUrl = (effects: T.Effects, mode: 'const' | 'once') =>
  bridgeUrl(
    effects,
    { packageId: 'ollama', hostId: apiHostId, internalPort: port },
    mode,
  )
