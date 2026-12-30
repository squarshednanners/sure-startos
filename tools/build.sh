#!/usr/bin/env bash
# Builds sure_x86_64.s9pk and sure_aarch64.s9pk using only Docker, for machines
# without start-cli (such as Windows with Git Bash). On Linux or macOS with the
# StartOS tooling installed, run `make x86 arm` instead.
#
# The signing key lives in the Docker volume "sure-startos-key". Keep it.
set -euo pipefail
export MSYS_NO_PATHCONV=1

cd "$(dirname "$0")/.."
root="$(pwd -W 2>/dev/null || pwd)"

docker build -q -t sure-s9pk-builder "$root/tools/builder"
docker run --rm \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v "$root:/src" \
  -v sure-startos-key:/ws/.startos \
  sure-s9pk-builder bash -c '
    set -e
    start-cli s9pk init-workspace /ws >/tmp/init.log 2>&1 || { cat /tmp/init.log; exit 1; }
    mkdir /ws/sure-startos
    cd /src
    tar --exclude=node_modules --exclude=javascript --exclude="*.s9pk" -cf - . | tar -xf - -C /ws/sure-startos
    cd /ws/sure-startos
    [ -d .git ] || git init -q
    npm ci --silent
    make x86 arm
    cp ./*.s9pk /src/
  '
