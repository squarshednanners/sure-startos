import { primaryUrl } from './actions/setPrimaryUrl'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import { uiHostId, uiInterfaceId, uiPort } from './utils'

export const setInterfaces = sdk.setupInterfaces(async ({ effects }) => {
  const multi = sdk.MultiHost.of(effects, uiHostId)
  // The http protocol also adds HTTPS and sends X-Forwarded-* headers, which
  // Rails needs to accept form posts made over HTTPS.
  const origin = await multi.bindPort(uiPort, {
    protocol: 'http',
    preferredExternalPort: 80,
  })
  // What the Open button uses.
  // Only once one is chosen; otherwise StartOS picks what fits the connection.
  const chosen = await storeJson.read((s) => s.primaryUrl).const(effects)
  const preferredLauncherAddress = chosen
    ? await primaryUrl.bestUsable(effects).const()
    : null
  const ui = sdk.createInterface(effects, {
    name: i18n('Web Interface'),
    id: uiInterfaceId,
    description: i18n('The Sure web app'),
    type: 'ui',
    masked: false,
    schemeOverride: null,
    username: null,
    path: '',
    query: {},
    preferredLauncherAddress,
  })

  return [await origin.export([ui])]
})
