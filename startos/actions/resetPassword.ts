import { utils } from '@start9labs/start-sdk'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { accountMetadata, accountSpec, changeAccount } from './account'

export const resetPassword = sdk.Action.withInput(
  'reset-password',
  async ({ effects }) =>
    accountMetadata(
      effects,
      i18n('Reset Password'),
      i18n('Set a new password for an account'),
      i18n('This replaces the password and signs that user out.'),
    ),
  accountSpec,
  async () => null,
  async ({ effects, input }) => {
    const password = utils.getDefaultString({
      charset: 'a-z,A-Z,0-9',
      len: 24,
    })
    const email = await changeAccount(effects, 'reset-password', input.email, {
      ADMIN_PASSWORD: password,
    })

    return {
      version: '1',
      title: i18n('New Password'),
      message: i18n('Sign in with these. You can change the password in Sure.'),
      result: {
        type: 'group',
        value: [
          {
            type: 'single',
            name: i18n('Email'),
            description: null,
            value: email,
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
