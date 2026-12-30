import { smtpPrefill } from '@start9labs/start-sdk'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const inputSpec = sdk.InputSpec.of({
  smtp: sdk.inputSpecConstants.smtpInputSpec,
})

export const manageSmtp = sdk.Action.withInput(
  'manage-smtp',
  async () => ({
    name: i18n('Configure Email'),
    description: i18n(
      'Choose how Sure sends email, such as password resets and invitations',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),
  inputSpec,
  async () => ({
    smtp: smtpPrefill(await storeJson.read((s) => s.smtp).once()),
  }),
  async ({ effects, input }) => {
    // update, not merge: merge would keep fields of the previous selection.
    await storeJson.update(
      effects,
      (s) => s && { ...s, smtp: input.smtp as typeof s.smtp },
    )
  },
)
