import { storeJson } from './fileModels/store.json'
import { sdk } from './sdk'
import { postgresDb, postgresUser } from './utils'

// The database is dumped (data files are not portable between CPU types). The
// redis volume only holds the job queue and cache, so it is left out.
export const { createBackup, restoreInit } = sdk.setupBackups(async () =>
  sdk.Backups.withPgDump({
    imageId: 'postgres',
    dbVolume: 'db',
    mountpoint: '/var/lib/postgresql',
    pgdataPath: '/data',
    database: postgresDb,
    user: postgresUser,
    password: async () => {
      const password = await storeJson.read((s) => s.pgPassword).once()
      if (!password) throw new Error('No database password in store.json')
      return password
    },
  })
    .addVolume('main')
    .addVolume('startos'),
)
