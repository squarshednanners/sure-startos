#!/usr/bin/env bash
# Runs Sure with sign-up closed, creates the admin with the same script the
# package uses, and checks what a visitor and the admin can each do.
# Also covers sign-up modes, the reset scripts, usage reporting, market data
# defaults and the Ollama link. Needs Docker and Node 22.18+. Creates and removes only "suretest-*" containers and volumes.
set -euo pipefail
export MSYS_NO_PATHCONV=1
cd "$(dirname "$0")/.."
root="$(pwd -W 2>/dev/null || pwd)"
IMG=ghcr.io/we-promise/sure:2026.12.9
URL=http://127.0.0.1:39001
tmp="$(mktemp -d)"
cleanup() {
  docker rm -f suretest-mempool suretest-ollama suretest-worker suretest-web suretest-valkey suretest-pg >/dev/null 2>&1 || true
  docker volume rm suretest-db suretest-st >/dev/null 2>&1 || true
  rm -rf "$tmp"
}
trap cleanup EXIT
cleanup; tmp="$(mktemp -d)"
tmp="$(cd "$tmp" && (pwd -W 2>/dev/null || pwd))" # Windows curl needs a Windows path

FIXED=()
while read -r kv; do FIXED+=(-e "$kv"); done < <(node --no-warnings -e \
  "import('./startos/utils.ts').then(u => Object.entries(u.fixedSureEnv ?? {ONBOARDING_STATE:'closed',RAILS_FORCE_SSL:'false',RAILS_ASSUME_SSL:'false'}).forEach(([k,v]) => console.log(k+'='+v)))" | tr -d '\r')

ENVS=(-e SELF_HOSTED=true "${FIXED[@]}" -e APP_DOMAIN=sure.local:49200 -e APP_PROTOCOL=https
  -e "SECRET_KEY_BASE=$(openssl rand -hex 64)" -e DB_HOST=127.0.0.1 -e DB_PORT=5432
  -e POSTGRES_USER=sure -e POSTGRES_PASSWORD=testpw -e POSTGRES_DB=sure_production
  -e REDIS_URL=redis://127.0.0.1:6379/1)

docker run -d --name suretest-pg -p 127.0.0.1:39001:3000 -p 127.0.0.1:39002:11434 \
  --add-host us.i.posthog.com:127.0.0.1 -v suretest-db:/var/lib/postgresql \
  -e POSTGRES_USER=sure -e POSTGRES_PASSWORD=testpw -e POSTGRES_DB=sure_production \
  postgres:16.16-bookworm -c listen_addresses=127.0.0.1 >/dev/null
docker run -d --name suretest-valkey --network container:suretest-pg valkey/valkey:8.1.13-alpine valkey-server --bind 127.0.0.1 >/dev/null
docker run --rm --user root -v suretest-st:/rails/storage --entrypoint chown $IMG -R 1000:1000 /rails/storage
for _ in $(seq 30); do docker exec suretest-pg pg_isready -q -h 127.0.0.1 -U sure && break; sleep 2; done
docker run -d --name suretest-web --network container:suretest-pg -v suretest-st:/rails/storage \
  -v "$root/assets:/startos-assets:ro" -v "$root/assets/mailer-protocol.rb:/rails/config/initializers/zz_startos_mailer_protocol.rb:ro" "${ENVS[@]}" $IMG >/dev/null
for _ in $(seq 90); do curl -fs $URL/up >/dev/null && break; sleep 3; done

create_admin() {
  docker exec -e ADMIN_EMAIL=Admin@Example.com -e "ADMIN_PASSWORD=$1" suretest-web \
    ./bin/rails runner /startos-assets/create-admin.rb
}
sql() { docker exec suretest-pg psql -U sure -d sure_production -Atc "$1"; }
failed=0
check() { if [ "$2" = "$3" ]; then echo "PASS $1"; else echo "FAIL $1: expected '$3', got '$2'"; failed=1; fi; }
token() { grep -o 'name="csrf-token" content="[^"]*"' | head -1 | sed 's/.*content="//;s/"$//'; }
sign_in() {
  local t; t=$(curl -s -c "$tmp/jar" -b "$tmp/jar" $URL/sessions/new | token)
  curl -s -o "$tmp/body" -w "%{redirect_url}" -c "$tmp/jar" -b "$tmp/jar" -H "Origin: $URL" \
    --data-urlencode "authenticity_token=$t" --data-urlencode "email=admin@example.com" \
    --data-urlencode "password=$1" $URL/sessions
}

check "sign-up page is closed" "$(curl -s -o "$tmp/body" -w '%{redirect_url}' $URL/registration/new)" "$URL/sessions/new"
create_admin 'First-Pass-1!'
check "one super admin exists" "$(sql 'select role from users')" "super_admin"
check "admin can sign in" "$(sign_in 'First-Pass-1!')" "$URL/"
check "admin reaches the app" "$(curl -sL -o "$tmp/body" -w '%{http_code}' -b "$tmp/jar" $URL/)" "200"
create_admin 'Second-Pass-2!'
check "running again adds no user" "$(sql 'select count(*) from users')" "1"
rm -f "$tmp/jar"
check "running again keeps the password" "$(sign_in 'First-Pass-1!')" "$URL/"

mail_link="$(docker exec suretest-web ./bin/rails runner '
  m = PasswordMailer.with(user: User.first).password_reset.message
  puts "LINK " + (m.html_part || m).body.decoded[%r{https?://[^"\s]*password_reset}].to_s' | sed -n 's/^LINK //p')"
check "password reset links use HTTPS" "${mail_link%%/password_reset}" "https://sure.local:49200"

# The package's Background Jobs health check looks for the booted worker.
docker run -d --name suretest-worker --network container:suretest-pg -v suretest-st:/rails/storage \
  "${ENVS[@]}" $IMG bundle exec sidekiq >/dev/null
worker=no
for _ in $(seq 30); do docker exec suretest-worker pgrep -f '^sidekiq ' >/dev/null && worker=yes && break; sleep 2; done
check "worker health check finds Sidekiq" "$worker" "yes"

# ---- Reset Password ----
rm -f "$tmp/jar"; sign_in 'First-Pass-1!' >/dev/null
cp "$tmp/jar" "$tmp/old-session"
reset="$(docker exec -e ADMIN_PASSWORD='Reset-Pass-3!' suretest-web ./bin/rails runner /startos-assets/reset-password.rb 2>&1)" || { echo "FAIL reset script:"; grep -vE " (INFO|WARN) " <<<"$reset" | head -20; exit 1; }
check "reset reports the sign-in email" "$(sed -n 's/^STARTOS_EMAIL=//p' <<<"$reset")" "admin@example.com"
check "reset signs out existing sessions" "$(curl -s -o "$tmp/body" -w '%{redirect_url}' -b "$tmp/old-session" $URL/)" "$URL/sessions/new"
rm -f "$tmp/jar"
check "old password stops working" "$(sign_in 'First-Pass-1!')" ""
rm -f "$tmp/jar"
check "new password works" "$(sign_in 'Reset-Pass-3!')" "$URL/"

# ---- Usage reporting ----
RUNNER_ENV=()
runner() { docker exec "${RUNNER_ENV[@]}" suretest-web ./bin/rails runner "$1" 2>/dev/null || true; }
check "usage reporting is off" "$(runner 'puts "R=#{Usage.enabled?("job_served_daily")}"' | sed -n 's/^R=//p')" "false"

# script NAME [VAR=value...]: runs one of the package's assets like its action does.
script() {
  local name=$1; shift; local e=() v
  for v in "$@"; do e+=(-e "$v"); done
  docker exec "${e[@]}" suretest-web ./bin/rails runner "/startos-assets/$name.rb" 2>&1 | grep -vE " (INFO|WARN) " || true
}

# ---- Sign-up switch ----
page() { curl -s -o "$tmp/body" -w '%{http_code}' "$URL$1"; }
# register EMAIL [invitation-token]
register() {
  rm -f "$tmp/reg"
  local t; t=$(curl -s -c "$tmp/reg" -b "$tmp/reg" "$URL/registration/new${2:+?invitation=$2}" | token || true)
  curl -s -o "$tmp/body" -c "$tmp/reg" -b "$tmp/reg" -H "Origin: $URL" \
    --data-urlencode "authenticity_token=$t" --data-urlencode "user[email]=$1" \
    --data-urlencode "user[password]=Member-Pass-4!" --data-urlencode "user[password_confirmation]=Member-Pass-4!" \
    ${2:+--data-urlencode "user[invitation]=$2"} $URL/registration || true
}
users() { sql 'select count(*) from users'; }
invite="$(runner 'a = User.super_admin.first; puts "T=" + Invitation.create!(family: a.family, inviter: a, email: "member@example.com", role: "member").token' | sed -n 's/^T=//p')"
script signup-mode SIGNUP_MODE=invite_only >/dev/null
register stranger@example.com
check "invitations only: a stranger cannot register" "$(users)" "1"
register member@example.com "$invite"
check "invitations only: an invited person can register" "$(users)" "2"
check "the invited person joins the admin's family" "$(sql 'select count(distinct family_id) from users')" "1"
script signup-mode SIGNUP_MODE=open >/dev/null
check "open: the sign-up page shows" "$(page /registration/new)" "200"
script signup-mode SIGNUP_MODE=closed >/dev/null
check "closed: the sign-up page is gone" "$(page /registration/new)" "302"

check "reads the current sign-up mode" "$(script signup-mode | sed -n 's/^STARTOS_MODE=//p')" "closed"

# ---- Reset any user's password ----
out="$(script reset-password ADMIN_EMAIL=' Member@Example.com ' ADMIN_PASSWORD='Member-New-5!')"
check "resets the named user" "$(sed -n 's/^STARTOS_EMAIL=//p' <<<"$out")" "member@example.com"
rm -f "$tmp/jar"
check "resetting a member leaves the admin alone" "$(sign_in 'Reset-Pass-3!')" "$URL/"
out="$(script reset-password ADMIN_EMAIL=nobody@example.com ADMIN_PASSWORD='Member-New-5!')"
check "an unknown email is reported" "$(grep -c '^STARTOS_ERROR=no-account' <<<"$out" || true)" "1"

# ---- Reset two-factor ----
runner 'u = User.find_by(email: "member@example.com"); u.setup_mfa!; u.enable_mfa!; u.sessions.create!' >/dev/null
check "member has two-factor on" "$(sql "select count(*) from users where otp_required")" "1"
out="$(script reset-mfa ADMIN_EMAIL=member@example.com)"
check "two-factor reset reports the user" "$(sed -n 's/^STARTOS_EMAIL=//p' <<<"$out")" "member@example.com"
check "two-factor is off" "$(sql "select count(*) from users where otp_required or otp_secret is not null")" "0"
check "two-factor reset signs that user out" "$(sql "select count(*) from sessions s join users u on u.id = s.user_id where u.role = 'member'")" "0"
out="$(script reset-mfa)"
check "no email means the main admin" "$(sed -n 's/^STARTOS_EMAIL=//p' <<<"$out")" "admin@example.com"

# The mobile app and other OAuth clients are signed out too.
runner 'u = User.find_by(email: "member@example.com"); a = Doorkeeper::Application.create!(name: "t", redirect_uri: "https://example.com/cb", scopes: "read_write"); Doorkeeper::AccessToken.create!(application: a, resource_owner_id: u.id, expires_in: 3600, scopes: "read_write")' >/dev/null
live_tokens() { sql 'select count(*) from oauth_access_tokens where revoked_at is null'; }
check "member has an app token" "$(live_tokens)" "1"
script reset-mfa ADMIN_EMAIL=member@example.com >/dev/null
check "two-factor reset revokes app tokens" "$(live_tokens)" "0"

# A blank email must not pick a deactivated admin.
sql "update users set role = 'super_admin' where role = 'member'; update users set active = false where created_at = (select min(created_at) from users)" >/dev/null
check "blank email skips a deactivated admin" "$(script reset-password ADMIN_PASSWORD='Skip-Pass-6!' | sed -n 's/^STARTOS_EMAIL=//p')" "member@example.com"
sql "update users set active = true; update users set role = 'member' where created_at = (select max(created_at) from users)" >/dev/null

# ---- Market data default ----
provider() { runner 'puts "R=#{Setting.exchange_rate_provider}/#{Setting.enabled_securities_providers.join(",")}"' | sed -n 's/^R=//p'; }
runner 'Setting.twelve_data_api_key = "k"' >/dev/null
script market-data >/dev/null
check "a Twelve Data user is left alone" "$(provider)" "twelve_data/twelve_data"
runner 'Setting.twelve_data_api_key = nil' >/dev/null
script market-data >/dev/null
check "Yahoo Finance is the default" "$(provider)" "yahoo_finance/yahoo_finance"
runner 'Setting.exchange_rate_provider = "twelve_data"; Setting.securities_providers = "twelve_data"' >/dev/null
script market-data >/dev/null
check "a choice made in Sure is kept" "$(provider)" "twelve_data/twelve_data"

# ---- Local AI through Ollama ----
docker run -d --name suretest-ollama --network container:suretest-pg ollama/ollama:0.40.24 >/dev/null
for _ in $(seq 30); do curl -fs http://127.0.0.1:39002/api/tags >/dev/null && break; sleep 2; done
docker exec suretest-ollama ollama pull smollm:135m >/dev/null 2>&1
ai="$(node --no-warnings tools/test-ollama.mjs http://127.0.0.1:39002 smollm:135m | tr -d '\r' || true)"
check "offers the downloaded model and gives it room" "$(sed -n 's/^num_ctx=//p' <<<"$ai")" "32768"
while read -r kv; do [ -n "$kv" ] && RUNNER_ENV+=(-e "$kv"); done < <(sed -n 's/^env //p' <<<"$ai")
reply="$(runner 'p = Provider::Registry.preferred_llm_provider; r = p.chat_response("Say hi", model: ENV["OPENAI_MODEL"]); puts "R=#{r.success?}"' | sed -n 's/^R=//p')"
check "Sure gets an answer from Ollama" "$reply" "true"
RUNNER_ENV=()

# ---- Own Mempool ----
docker run -d --name suretest-mempool --network container:suretest-pg -v "$root/tools:/t:ro" node:22-bookworm node /t/test-mempool-stub.mjs >/dev/null
sleep 2
RUNNER_ENV=()
while read -r kv; do RUNNER_ENV+=(-e "$kv"); done < <(node --no-warnings -e \
  "import('./startos/mempool.ts').then(m => Object.entries(m.mempoolEnv(m.normalizeMempoolUrl('http://127.0.0.1:39100'))).forEach(([k,v]) => console.log(k+'='+v)))" 2>/dev/null | tr -d '\r')
check "Sure looks up addresses on the given Mempool" "$(runner 'puts "R=#{Provider::MempoolSpace.new.get_address("bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq")["stub"]}"' | sed -n 's/^R=//p')" "true"
RUNNER_ENV=()

[ "$failed" = 0 ] && echo "ALL PASSED" || { echo "SOME FAILED"; exit 1; }
