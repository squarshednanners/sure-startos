# Updating the upstream version

Sure is pulled as a published image, `ghcr.io/we-promise/sure`, from [`we-promise/sure`](https://github.com/we-promise/sure). PostgreSQL and Valkey are pinned beside it. All three pins are `images.<name>.source.dockerTag` in `startos/manifest/index.ts`.

## Determining the upstream version

- **Sure** (`images.sure`): pick the highest stable release, skipping alphas and release candidates:

  ```sh
  gh api 'repos/we-promise/sure/releases?per_page=100' --jq '.[] | select(.draft == false and .prerelease == false) | .tag_name'
  ```

- **PostgreSQL** (`images.postgres`): the newest `bookworm` tag of the major version already pinned, from [Docker Hub](https://hub.docker.com/_/postgres/tags). A new major cannot read the old data directory, so it needs a migration.

- **Valkey** (`images.valkey`): the newest `alpine` tag of the major version already pinned, from [Docker Hub](https://hub.docker.com/r/valkey/valkey/tags).

## Applying the bump

Confirm the image exists before pinning it:

```sh
docker manifest inspect ghcr.io/we-promise/sure:<new version>
```

Set `dockerTag` to the release tag without its leading `v`. `tools/test-admin.sh` names the same images, so change them there too.

In `startos/versions/current.ts`, set `version` to the new Sure version followed by `:0` and write new release notes in every language, with a link to Sure's notes. A wrapper-only change raises the number after the colon instead.

For Sure, the package relies on upstream behavior that can change between releases:

- Compare `compose.example.yml` and `bin/docker-entrypoint` for new services or environment variables.
- The scripts in `assets/` call Sure's models directly.
- `assets/mailer-protocol.rb` is needed only while upstream ignores `APP_PROTOCOL`.
