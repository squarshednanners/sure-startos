# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

## This repo

- **Never regenerate `secretKeyBase`** — Sure derives its database encryption keys from it.
- **Do not set `EXCHANGE_RATE_PROVIDER` or `SECURITIES_PROVIDER`** — they lock the choice in Sure's settings. `assets/market-data.rb` sets the default in the database once.
- **Keep the local AI variables while a model is connected, even if Ollama is unreachable** — without them Sure falls back to a saved cloud key.
- **Never let Bitcoin lookups fall back to mempool.space** once this server's Mempool was used — `startos/mempool.ts` points them at a dead address instead.
- **Do not import from `mempool-startos`** — its utils pull in Bitcoin, Lightning and Tor packages, so its host id and port are written out in `startos/mempoolLocal.ts`.
- **Test with `bash tools/test-admin.sh` and `node --no-warnings tools/test-url-env.mjs`.** The first runs the `assets/*.rb` scripts and the Ollama link against real images; it needs Docker, and pulls Ollama and a small model.
- **`tools/build.sh` builds with Docker only,** for hosts without `start-cli`. It signs with the key in the Docker volume `sure-startos-key`. Back it up (`docker run --rm -v sure-startos-key:/k alpine tar -c -C /k . > key-backup.tar`) and never commit the backup.
- **`ollama-startos` follows its `next` branch**, for its port and host id. `package-lock.json` records the commit; `npm update ollama-startos` moves it.
