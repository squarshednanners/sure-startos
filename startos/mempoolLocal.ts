import { T } from '@start9labs/start-sdk'
import { bridgeUrl } from './bridge'

/** This server's Mempool web interface, which also serves its API. */
export const localMempool = (effects: T.Effects, mode: 'const' | 'once') =>
  bridgeUrl(
    effects,
    // mempool-startos's mainHostId and uiPort. Not imported: its utils would
    // pull in its Bitcoin, Lightning and Tor dependencies.
    { packageId: 'mempool', hostId: 'main', internalPort: 8080 },
    mode,
  )
