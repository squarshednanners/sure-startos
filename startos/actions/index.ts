import { sdk } from '../sdk'
import { createAdmin } from './createAdmin'
import { localAi } from './localAi'
import { manageSmtp } from './manageSmtp'
import { useMempool } from './mempool'
import { resetMfa } from './resetMfa'
import { resetPassword } from './resetPassword'
import { primaryUrl } from './setPrimaryUrl'
import { signups } from './signups'

export const actions = sdk.Actions.of()
  .addAction(createAdmin)
  .addAction(resetPassword)
  .addAction(resetMfa)
  .addAction(signups)
  .addAction(localAi)
  .addAction(useMempool)
  .addAction(manageSmtp)
  .addAction(primaryUrl.action)
