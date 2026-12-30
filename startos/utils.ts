export const uiPort = 3000
export const uiHostId = 'ui'
export const uiInterfaceId = 'ui'

export const postgresUser = 'sure'
export const postgresDb = 'sure_production'

/** Where Sure keeps uploads (Active Storage). */
export const storageDir = '/rails/storage'

/** What any Rails process needs to reach the database and read its data. */
export const databaseEnv = (secretKeyBase: string, pgPassword: string) => ({
  SELF_HOSTED: 'true',
  SECRET_KEY_BASE: secretKeyBase,
  DB_HOST: '127.0.0.1',
  DB_PORT: '5432',
  POSTGRES_USER: postgresUser,
  POSTGRES_PASSWORD: pgPassword,
  POSTGRES_DB: postgresDb,
  REDIS_URL: 'redis://127.0.0.1:6379/1',
})

/** Settings every install gets, whatever is configured. */
export const fixedSureEnv = {
  // StartOS terminates TLS, and also serves plain HTTP on the LAN and Tor.
  RAILS_FORCE_SSL: 'false',
  RAILS_ASSUME_SSL: 'false',
  // No public sign-up unless it is turned on.
  ONBOARDING_STATE: 'closed',
  // No daily usage events to Sure's developers, and no feedback surveys.
  POSTHOG_FEEDBACK_ENABLED: 'false',
}
