import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { runAsset } from '../runAsset'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

const inputSpec = InputSpec.of({
  mode: Value.select({
    name: i18n('Who can create an account'),
    description: null,
    default: 'closed',
    values: {
      closed: i18n('Nobody, invitations included'),
      invite_only: i18n('People you invite from Sure'),
      open: i18n('Anyone who can reach this address'),
    },
  }),
})

export const signups = sdk.Action.withInput(
  'sign-ups',
  async ({ effects }) => ({
    name: i18n('Sign-ups'),
    description: i18n('Choose who can create an account'),
    warning: null,
    allowedStatuses: 'only-running',
    group: null,
    visibility: (await storeJson.read((s) => s.adminCreated).const(effects))
      ? 'enabled'
      : 'hidden',
  }),
  inputSpec,
  // Sure's own settings can change it too, so ask Sure.
  async ({ effects }) => {
    const out = await runAsset(effects, 'signup-mode', {})
    const mode = out.match(/^STARTOS_MODE=(closed|invite_only|open)$/m)?.[1]
    return mode ? { mode: mode as 'closed' | 'invite_only' | 'open' } : null
  },
  async ({ effects, input }) => {
    const out = await runAsset(effects, 'signup-mode', {
      SIGNUP_MODE: input.mode,
    })
    if (!/^STARTOS_OK=1$/m.test(out)) {
      throw new Error(i18n('The change could not be made'))
    }
  },
)
