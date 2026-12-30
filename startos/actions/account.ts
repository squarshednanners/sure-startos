import { T } from '@start9labs/start-sdk'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { runAsset } from '../runAsset'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

/** Which account an action works on. */
export const accountSpec = InputSpec.of({
  email: Value.text({
    name: i18n('Email'),
    description: i18n('Leave blank for the main admin account'),
    default: null,
    required: false,
    inputmode: 'email',
    masked: false,
    placeholder: null,
  }),
})

export const accountMetadata = async (
  effects: T.Effects,
  name: string,
  description: string,
  warning: string,
) => ({
  name,
  description,
  warning,
  // The database has to be running.
  allowedStatuses: 'only-running' as const,
  group: null,
  visibility: (await storeJson.read((s) => s.adminCreated).const(effects))
    ? ('enabled' as const)
    : ('hidden' as const),
})

/** Runs an account script and returns the email it changed. */
export async function changeAccount(
  effects: T.Effects,
  script: string,
  email: string | null,
  env: Record<string, string> = {},
): Promise<string> {
  const out = await runAsset(effects, script, {
    ...env,
    ADMIN_EMAIL: email ?? '',
  })
  if (/^STARTOS_ERROR=no-account$/m.test(out)) {
    throw new Error(i18n('No account uses that email'))
  }
  const changed = out.match(/^STARTOS_EMAIL=(.+)$/m)?.[1]
  if (!changed) throw new Error(i18n('The change could not be made'))
  return changed
}
