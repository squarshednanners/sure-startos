import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { accountMetadata, accountSpec, changeAccount } from './account'

export const resetMfa = sdk.Action.withInput(
  'reset-mfa',
  async ({ effects }) =>
    accountMetadata(
      effects,
      i18n('Reset Two-Factor Login'),
      i18n('Turn off two-factor login for an account that is locked out'),
      i18n(
        'This removes the authenticator and passkeys, and signs that user out.',
      ),
    ),
  accountSpec,
  async () => null,
  async ({ effects, input }) => {
    const email = await changeAccount(effects, 'reset-mfa', input.email)
    return {
      version: '1',
      title: i18n('Two-Factor Login Off'),
      message: i18n(
        'Sign in with the password, then turn two-factor login back on in Sure.',
      ),
      result: {
        type: 'single',
        value: email,
        masked: false,
        copyable: true,
        qr: false,
        launchable: false,
      },
    }
  },
)
