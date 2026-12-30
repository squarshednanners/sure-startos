import { utils } from '@start9labs/start-sdk'
import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'

// Generates each secret only when it is missing, so updates and restores keep
// the values the existing database was encrypted with.
export const seedFiles = sdk.setupOnInit(async (effects) => {
  const store = await storeJson.read().once()

  await storeJson.merge(effects, {
    secretKeyBase:
      store?.secretKeyBase ??
      utils.getDefaultString({ charset: 'a-f,0-9', len: 128 }),
    pgPassword:
      store?.pgPassword ??
      utils.getDefaultString({ charset: 'a-z,A-Z,0-9', len: 32 }),
  })
})
