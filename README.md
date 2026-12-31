<p align="center">
  <img src="icon.svg" alt="Sure Logo" width="21%">
</p>

# Sure on StartOS

> Everything not listed in this document should behave the same as upstream
> Sure. If a feature, setting, or behavior is not mentioned here, the upstream
> documentation is accurate and fully applicable — see the Documentation section
> of `instructions.md` for links.

[Sure](https://github.com/we-promise/sure) is a personal finance app for accounts, budgets, investments and net worth. It is a community fork of Maybe Finance and is not affiliated with or endorsed by Maybe Finance Inc.

- **Upstream repo:** <https://github.com/we-promise/sure>
- **Wrapper repo:** <https://github.com/squarshednanners/sure-startos>

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

The package runs unmodified upstream images, for x86_64 and aarch64. Sure's image serves both the web app and the background worker.

| Subcontainer | Image | Runs |
| --- | --- | --- |
| `web` | `ghcr.io/we-promise/sure` | Image entrypoint: migrates the database, then serves |
| `worker` | `ghcr.io/we-promise/sure` | `bundle exec sidekiq` |
| `postgres` | `postgres` | PostgreSQL, loopback only |
| `valkey` | `valkey/valkey` | Job queue and cache, loopback only (replaces upstream's Redis) |

Short-lived subcontainers run the package's Ruby scripts from `assets/`: `create-admin` and `market-data` during start, and one per account or sign-up action.

## Volume and Data Layout

Four volumes separate uploads, the database, the queue and the package's own state.

| Volume | Mount Point | Purpose |
| --- | --- | --- |
| `main` | `/rails/storage` (subpath `storage`) | Uploaded files |
| `db` | `/var/lib/postgresql` | PostgreSQL data |
| `redis` | `/data` | Valkey snapshot |
| `startos` | not mounted | `store.json` |

## File Models

One model, `store.json`, holds the package's state. Sure's own settings live in its database and are not modeled.

| Key | Written by | Notes |
| --- | --- | --- |
| `secretKeyBase`, `pgPassword` | Generated when missing | Never rotated. Sure derives its encryption keys from `secretKeyBase` |
| `smtp`, `primaryUrl` | Their actions | |
| `adminEmail`, `adminPassword`, `adminCreated` | Create Admin Account, first start | The password is removed once the account exists |
| `localAiModel`, `localAiSource` | Connect Local AI | The model Sure uses and the one it was copied from |
| `marketDataDefaulted` | First start | Records that the market data default was applied |
| `mempoolMode`, `mempoolCustomUrl` | Bitcoin Lookups | Unset means automatic |
| `mempoolUsed` | A start that finds this server's Mempool; cleared by choosing the public one | Stops lookups falling back to mempool.space |

Settings are passed to Sure as environment variables, so they apply on every start. A variable the package sets disables the matching field in Sure's settings, except `ONBOARDING_STATE`, which is only a default.

## Dependencies

Sure needs no other service. Both of these are used only when present.

| Dependency | Required | Health check | Used for |
| --- | --- | --- | --- |
| `ollama` | Optional: only while a local model is connected | `primary` | Sure's AI features, over the internal network |
| `mempool` | Optional: only with automatic lookups, once Mempool has been installed | `api`, `webui` | Bitcoin address lookups, over the internal network |

## Network Access and Interfaces

One interface serves the whole app, and Sure's own login protects it.

| Interface | Id | Type | Port | Protocol |
| --- | --- | --- | --- | --- |
| Web Interface | `ui` | ui | 3000 | HTTP and HTTPS |

The Open button uses the primary URL once one is set.

## Installation and First-Run Flow

Upstream lets the first visitor register; here sign-up is closed and the first account is created for you.

1. Install raises a critical task for **Create Admin Account**, which takes an email address and shows a generated password.
2. The first start creates the database, then the super admin account.
3. Once per install, Yahoo Finance becomes the market data provider, unless a provider was already chosen or a Twelve Data key entered.

## Actions

Each account and sign-up action starts a Rails process against the running database, so expect a short wait. All appear once the admin account exists, except where noted.

### Create Admin Account

- **When to run it:** at install, when the task asks.
- **What it changes:** stores the email and a new password; the account is created on the next start.
- **Repeat safety:** hidden once the account exists. Running it again before the first start replaces the password.

### Reset Password

- **When to run it:** a user cannot sign in and email reset is not available.
- **What it changes:** sets a new password for the account with that email, or the main admin if blank, and signs out its sessions. Two-factor login stays on.
- **Outputs:** the email and the new password.
- **Repeat safety:** each run replaces the password.

### Reset Two-Factor Login

- **When to run it:** a user has lost their authenticator, backup codes and passkeys.
- **What it changes:** removes them for one account and signs out its sessions and apps. API keys and the password are kept.
- **Repeat safety:** safe; a second run only signs the user out again.

### Sign-ups

- **When to run it:** to invite family members, or to open or close registration.
- **What it changes:** Sure's own onboarding setting, which Sure's settings page can also change. Closed blocks invitations too.
- **Cost:** opening the form also reads the current setting. No restart.
- **Repeat safety:** idempotent.

### Connect Local AI

Available before the admin account exists.

- **When to run it:** to use a model on this server's Ollama, or to stop using it.
- **What it changes:** creates a copy of the model in Ollama with a larger context (`sure-<name>`, sharing its weights) and points Sure's AI at it. This overrides cloud AI, external assistant and categorization settings until turned off.
- **What happens next:** Sure restarts. If Ollama is unavailable, AI requests fail instead of going elsewhere.
- **Repeat safety:** idempotent. Turning it off leaves the copy in Ollama.

### Bitcoin Lookups

Available before the admin account exists.

- **When to run it:** to use a Mempool other than this server's, or to go back to mempool.space. Nothing is needed to use an installed Mempool.
- **What it changes:** where Sure looks up tracked Bitcoin addresses (`MEMPOOL_SPACE_URL`). Automatic uses this server's Mempool when installed. Without one it uses mempool.space, unless a local Mempool was used before, in which case lookups fail.
- **What happens next:** Sure restarts. If the chosen Mempool is unavailable, lookups fail instead of going elsewhere. It needs an indexer (Fulcrum or Electrs) to answer address lookups.
- **Repeat safety:** idempotent. Only choosing the public mempool.space forgets that this server's Mempool was used.

### Configure Email

Available before the admin account exists.

- **When to run it:** so Sure can send invitations, password resets and email confirmations.
- **What it changes:** off, the StartOS system SMTP, or custom SMTP.
- **What happens next:** Sure restarts.

### Set Primary URL

Available before the admin account exists.

- **When to run it:** email links, passkeys or the Open button use the wrong address.
- **What it changes:** `APP_DOMAIN`, `APP_PROTOCOL` and, for HTTPS, the passkey settings. Changing the host name means registering passkeys again.
- **What happens next:** Sure restarts.

## Tasks

One task, which blocks the service until it is cleared.

| Task | Severity | Raised when | Cleared when |
| --- | --- | --- | --- |
| Create Admin Account | `critical` | No admin account exists and none is pending | The action runs |

## Health Checks

Two checks cover the web app and the worker.

| Check | Method | Grace period | If it fails |
| --- | --- | --- | --- |
| Web Interface | `GET /up` succeeds | Five minutes, for migrations | Read the logs for a failed migration or a database that did not start |
| Background Jobs | The Sidekiq process has booted | Two minutes | Syncs, imports and emails stop. It does not probe the queue |

## Backups and Restore

The database is dumped with `pg_dump` rather than copied, and restored by replaying the dump.

- **Included:** the database dump, uploaded files (`main`) and `store.json` (`startos`), with the encryption secret.
- **Excluded:** the `redis` volume, so queued background jobs are lost.
- **After restore:** nothing to re-enter. A connected local model needs Ollama installed with that model.

## Limitations and Differences

1. **Usage events and feedback surveys are off** (`POSTHOG_FEEDBACK_ENABLED=false`); upstream sends them by default.
2. **Upstream's `sure-backup` service and off-site copy are replaced** by StartOS backups.
3. **Upstream environment variables with no in-app setting are not exposed**, for example OIDC or S3 storage.
4. **Email links use HTTPS through a mounted initializer** (`assets/mailer-protocol.rb`), because upstream ignores `APP_PROTOCOL`.
5. **`ALLOWED_HOSTS` is not set**, so Sure answers to any host name that reaches it.

---

## Quick Reference for AI Consumers

```yaml
package_id: sure
image: ghcr.io/we-promise/sure
architectures:
  - x86_64
  - aarch64
subcontainers:
  - web
  - worker
  - postgres
  - valkey
volumes:
  main: /rails/storage
  db: /var/lib/postgresql
  redis: /data
  startos: null # not mounted
file_models:
  - store.json
startos_managed_env_vars:
  - SELF_HOSTED
  - SECRET_KEY_BASE
  - DB_HOST
  - DB_PORT
  - POSTGRES_USER
  - POSTGRES_PASSWORD
  - POSTGRES_DB
  - REDIS_URL
  - RAILS_FORCE_SSL
  - RAILS_ASSUME_SSL
  - ONBOARDING_STATE
  - POSTHOG_FEEDBACK_ENABLED
  - APP_DOMAIN
  - APP_PROTOCOL
  - WEBAUTHN_RP_ID
  - WEBAUTHN_ALLOWED_ORIGINS
  - SMTP_ADDRESS
  - SMTP_PORT
  - SMTP_USERNAME
  - SMTP_PASSWORD
  - SMTP_TLS_ENABLED
  - EMAIL_SENDER
  # Unless lookups go to the public mempool.space
  - MEMPOOL_SPACE_URL
  # Only while a local AI model is connected
  - LLM_PROVIDER
  - ASSISTANT_TYPE
  - CATEGORIZATION_PROVIDER
  - OPENAI_URI_BASE
  - OPENAI_ACCESS_TOKEN
  - OPENAI_MODEL
  - LLM_CONTEXT_WINDOW
  - OPENAI_REQUEST_TIMEOUT
  - AI_RESPONSE_TIMEOUT
dependencies:
  - ollama # optional
  - mempool # optional
interfaces:
  ui: { type: ui, port: 3000 }
actions:
  - create-admin
  - reset-password
  - reset-mfa
  - sign-ups
  - connect-local-ai
  - use-mempool
  - manage-smtp
  - set-primary-url
tasks:
  - { action: create-admin, severity: critical }
health_checks:
  - web
  - worker
```
