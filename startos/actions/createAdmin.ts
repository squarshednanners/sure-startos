import { utils } from '@start9labs/start-sdk'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const inputSpec = sdk.InputSpec.of({
  email: sdk.Value.text({
    name: i18n('Email'),
    description: i18n('You sign in to Sure with this address'),
    required: true,
    default: null,
    inputmode: 'email',
    patterns: [utils.Patterns.email],
  }),
})

export const createAdmin = sdk.Action.withInput(
  'create-admin',
  async ({ effects }) => ({
    name: i18n('Create Admin Account'),
    description: i18n('Create the first Sure account'),
    warning: null,
    allowedStatuses: 'only-stopped',
    group: null,
    visibility: (await storeJson.read((s) => s.adminCreated).const(effects))
      ? 'hidden'
      : 'enabled',
  }),
  inputSpec,
  async () => ({
    email: (await storeJson.read((s) => s.adminEmail).once()) ?? undefined,
  }),
  async ({ effects, input }) => {
    const password = utils.getDefaultString({
      charset: 'a-z,A-Z,0-9',
      len: 24,
    })
    // main creates the account on the next start, once the database exists.
    await storeJson.merge(effects, {
      adminEmail: input.email,
      adminPassword: password,
    })

    return {
      version: '1',
      title: i18n('Admin Account'),
      message: i18n(
        'Save this password now, then start Sure. You can change it in Sure.',
      ),
      result: {
        type: 'group',
        value: [
          {
            type: 'single',
            name: i18n('Email'),
            description: null,
            value: input.email,
            masked: false,
            copyable: true,
            qr: false,
            launchable: false,
          },
          {
            type: 'single',
            name: i18n('Password'),
            description: null,
            value: password,
            masked: true,
            copyable: true,
            qr: false,
            launchable: false,
          },
        ],
      },
    }
  },
)
