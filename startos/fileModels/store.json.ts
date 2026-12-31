import { FileHelper, smtpShape, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

const shape = z.looseObject({
  // Sure derives its database encryption keys from this: never regenerate it.
  secretKeyBase: z.string().optional().catch(undefined),
  pgPassword: z.string().optional().catch(undefined),
  primaryUrl: z.string().nullable().optional().catch(undefined),
  smtp: smtpShape,
  // The first account. The password is dropped once the account exists.
  adminEmail: z.string().optional().catch(undefined),
  adminPassword: z.string().optional().catch(undefined),
  adminCreated: z.boolean().optional().catch(undefined),
  // The Ollama model Sure uses, if one was connected.
  localAiModel: z.string().nullable().optional().catch(undefined),
  // The model it was copied from, to preselect in the form.
  localAiSource: z.string().nullable().optional().catch(undefined),
  marketDataDefaulted: z.boolean().optional().catch(undefined),
  // Where Bitcoin address lookups go. Unset means automatic.
  mempoolMode: z.enum(['auto', 'custom', 'public']).optional().catch(undefined),
  mempoolCustomUrl: z.string().nullable().optional().catch(undefined),
  // Set once this server's Mempool is used, so lookups never go back to the
  // public one without being asked.
  mempoolUsed: z.boolean().optional().catch(undefined),
})

export const storeJson = FileHelper.json(
  { base: sdk.volumes.startos, subpath: 'store.json' },
  shape,
)
