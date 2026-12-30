import { createAdmin } from '../actions/createAdmin'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

// Sign-up is closed, so this is how the first account gets made.
export const taskCreateAdmin = sdk.setupOnInit(async (effects) => {
  const store = await storeJson.read().once()
  if (store?.adminCreated || store?.adminPassword) return

  await sdk.action.createOwnTask(effects, createAdmin, 'critical', {
    reason: i18n('Create your account before starting Sure'),
  })
})
