import { T } from '@start9labs/start-sdk'
import { primaryUrl } from './actions/setPrimaryUrl'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { mempoolEnv, mempoolUrl } from './mempool'
import { localMempool } from './mempoolLocal'
import { aiEnv } from './ollama'
import { ollamaUrl } from './ollamaUrl'
import { sdk } from './sdk'
import { urlEnv } from './urlEnv'
import {
  databaseEnv,
  fixedSureEnv,
  postgresDb,
  postgresUser,
  storageDir,
  uiPort,
} from './utils'

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting Sure!'))

  // Only these fields restart the service when they change.
  const store = await storeJson
    .read((s) => ({
      secretKeyBase: s.secretKeyBase,
      pgPassword: s.pgPassword,
      smtp: s.smtp,
      localAiModel: s.localAiModel,
      mempoolMode: s.mempoolMode,
      mempoolCustomUrl: s.mempoolCustomUrl,
    }))
    .const(effects)
  // Read once: it is only set while the service is stopped.
  const admin = await storeJson
    .read((s) => ({ email: s.adminEmail, password: s.adminPassword }))
    .once()
  const marketDataDefaulted = await storeJson
    .read((s) => s.marketDataDefaulted)
    .once()
  const mempoolUsed = await storeJson.read((s) => s.mempoolUsed).once()
  if (!store?.secretKeyBase || !store.pgPassword) {
    throw new Error('Secrets are missing from store.json')
  }
  const { secretKeyBase, pgPassword } = store

  // ---- Email ----
  let smtp: T.SmtpValue | null = null
  if (store.smtp.selection === 'system') {
    smtp = await sdk.getSystemSmtp(effects).const()
    const from = store.smtp.value.customFrom
    if (smtp && from) smtp = { ...smtp, from }
  } else if (store.smtp.selection === 'custom') {
    const { host, from, username, password, security } =
      store.smtp.value.provider.value
    smtp = {
      host,
      from,
      username,
      password: password ?? null,
      port: Number(security.value.port),
      security: security.selection,
    }
  }

  const url = await primaryUrl.bestUsable(effects).const()

  // ---- Local AI ----
  const aiUrl = store.localAiModel ? await ollamaUrl(effects, 'const') : null

  // ---- Bitcoin address lookups ----
  const mempoolMode = store.mempoolMode ?? 'auto'
  // Watched, so installing or removing Mempool restarts Sure.
  const local =
    mempoolMode === 'auto' ? await localMempool(effects, 'const') : null
  const mempool = mempoolUrl({
    mode: mempoolMode,
    custom: store.mempoolCustomUrl ?? null,
    local,
    used: !!mempoolUsed,
  })

  // Recorded before anything starts, so removing Mempool can never turn into a
  // public lookup.
  if (local && !mempoolUsed) {
    await storeJson.merge(effects, { mempoolUsed: true })
  }

  // Shared by the web app and the background worker.
  const sureEnv: Record<string, string> = {
    ...databaseEnv(secretKeyBase, pgPassword),
    ...fixedSureEnv,
    ...urlEnv(url),
    ...mempoolEnv(mempool),
    ...(store.localAiModel && aiEnv(aiUrl, store.localAiModel)),
    ...(smtp && {
      SMTP_ADDRESS: smtp.host,
      SMTP_PORT: String(smtp.port),
      SMTP_USERNAME: smtp.username,
      SMTP_PASSWORD: smtp.password ?? '',
      SMTP_TLS_ENABLED: String(smtp.security === 'tls'),
      EMAIL_SENDER: smtp.from,
    }),
  }

  const sureMounts = sdk.Mounts.of()
    .mountVolume({
      volume: sdk.volumes.main,
      subpath: 'storage',
      mountpoint: storageDir,
      readonly: false,
    })
    .mountAssets({
      subpath: 'mailer-protocol.rb',
      mountpoint: '/rails/config/initializers/zz_startos_mailer_protocol.rb',
      type: 'file',
    })

  const webSub = sdk.SubContainer.of(
    effects,
    { imageId: 'sure' },
    sureMounts,
    'web',
  )
  const workerSub = sdk.SubContainer.of(
    effects,
    { imageId: 'sure' },
    sureMounts,
    'worker',
  )

  return (
    sdk.Daemons.of(effects)
      .addDaemon('postgres', {
        subcontainer: sdk.SubContainer.of(
          effects,
          { imageId: 'postgres' },
          sdk.Mounts.of().mountVolume({
            volume: sdk.volumes.db,
            subpath: null,
            mountpoint: '/var/lib/postgresql',
            readonly: false,
          }),
          'postgres',
        ),
        exec: {
          command: sdk.useEntrypoint(['-c', 'listen_addresses=127.0.0.1']),
          env: {
            POSTGRES_USER: postgresUser,
            POSTGRES_PASSWORD: pgPassword,
            POSTGRES_DB: postgresDb,
          },
        },
        ready: {
          display: null,
          fn: () =>
            sdk.healthCheck.checkPortListening(effects, 5432, {
              successMessage: i18n('The database is ready'),
              errorMessage: i18n('The database is not ready'),
            }),
        },
        requires: [],
      })
      .addDaemon('valkey', {
        subcontainer: sdk.SubContainer.of(
          effects,
          { imageId: 'valkey' },
          sdk.Mounts.of().mountVolume({
            volume: sdk.volumes.redis,
            subpath: null,
            mountpoint: '/data',
            readonly: false,
          }),
          'valkey',
        ),
        exec: {
          command: sdk.useEntrypoint(['valkey-server', '--bind', '127.0.0.1']),
        },
        ready: {
          display: null,
          fn: () =>
            sdk.healthCheck.checkPortListening(effects, 6379, {
              successMessage: i18n('The job queue is ready'),
              errorMessage: i18n('The job queue is not ready'),
            }),
        },
        requires: [],
      })
      // The image runs as uid 1000, but a new volume is owned by root.
      .addOneshot('chown-storage', {
        subcontainer: webSub,
        exec: {
          command: ['chown', '-R', '1000:1000', storageDir],
          user: 'root',
        },
        requires: [],
      })
      // The image entrypoint creates or migrates the database before serving.
      .addDaemon('web', {
        subcontainer: webSub,
        exec: { command: sdk.useEntrypoint(), env: sureEnv },
        ready: {
          display: i18n('Web Interface'),
          fn: () =>
            sdk.healthCheck.checkWebUrl(
              effects,
              `http://127.0.0.1:${uiPort}/up`,
              {
                accept: (r) => r.ok,
                successMessage: i18n('The web interface is ready'),
                errorMessage: i18n('The web interface is not ready'),
              },
            ),
          // The first start creates the whole database.
          gracePeriod: 300_000,
        },
        requires: ['postgres', 'valkey', 'chown-storage'],
      })
      // Waits for web so that migrations have finished.
      .addDaemon('worker', {
        subcontainer: workerSub,
        exec: {
          command: sdk.useEntrypoint(['bundle', 'exec', 'sidekiq']),
          env: sureEnv,
        },
        ready: {
          display: i18n('Background Jobs'),
          // Sidekiq renames its process once it has booted.
          fn: async () => {
            const { exitCode } = await workerSub.exec([
              'pgrep',
              '-f',
              '^sidekiq ',
            ])
            return exitCode === 0
              ? {
                  result: 'success',
                  message: i18n('Background jobs are running'),
                }
              : {
                  result: 'loading',
                  message: i18n('Background jobs are starting'),
                }
          },
          gracePeriod: 120_000,
        },
        requires: ['web'],
      })
      .addOneshot('create-admin', () => {
        const { email, password } = admin ?? {}
        if (!email || !password) return null
        return {
          subcontainer: sdk.SubContainer.of(
            effects,
            { imageId: 'sure' },
            sureMounts.mountAssets({
              subpath: null,
              mountpoint: '/startos-assets',
            }),
            'create-admin',
          ),
          exec: {
            fn: async (sub) => {
              await sub.execFail(
                ['./bin/rails', 'runner', '/startos-assets/create-admin.rb'],
                {
                  env: {
                    ...sureEnv,
                    ADMIN_EMAIL: email,
                    ADMIN_PASSWORD: password,
                  },
                  timeout: null,
                },
              )
              await storeJson.merge(effects, {
                adminCreated: true,
                adminPassword: undefined,
              })
              return null
            },
          },
          requires: ['web'],
        }
      })
      // Once per install: a market data provider that needs no API key.
      .addOneshot('market-data', () => {
        if (marketDataDefaulted) return null
        return {
          subcontainer: sdk.SubContainer.of(
            effects,
            { imageId: 'sure' },
            sureMounts.mountAssets({
              subpath: null,
              mountpoint: '/startos-assets',
            }),
            'market-data',
          ),
          exec: {
            fn: async (sub) => {
              await sub.execFail(
                ['./bin/rails', 'runner', '/startos-assets/market-data.rb'],
                { env: sureEnv, timeout: null },
              )
              await storeJson.merge(effects, { marketDataDefaulted: true })
              return null
            },
          },
          requires: ['web'],
        }
      })
  )
})
