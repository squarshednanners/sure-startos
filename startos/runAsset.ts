import { T } from '@start9labs/start-sdk'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import { databaseEnv } from './utils'

/**
 * Runs one of the Ruby scripts in assets/ against the running database and
 * returns what it printed.
 */
export async function runAsset(
  effects: T.Effects,
  script: string,
  env: Record<string, string>,
): Promise<string> {
  const store = await storeJson.read().once()
  if (!store?.secretKeyBase || !store.pgPassword) {
    throw new Error(i18n('Secrets are missing from store.json'))
  }
  const base = databaseEnv(store.secretKeyBase, store.pgPassword)

  const { stdout } = await sdk.SubContainer.withTemp(
    effects,
    { imageId: 'sure' },
    sdk.Mounts.of().mountAssets({
      subpath: null,
      mountpoint: '/startos-assets',
    }),
    script,
    (sub) =>
      sub.execFail(['./bin/rails', 'runner', `/startos-assets/${script}.rb`], {
        env: { ...base, ...env },
        timeout: null,
      }),
  )
  return String(stdout)
}
