#!/usr/bin/env bash
# List / soft-check env vars needed for Vercel + Railway production.
# Usage: export vars then ./scripts/check-prod-env.sh
# Does not call any cloud APIs; exit 1 if critical vars look missing.

set -euo pipefail

fail=0

need() {
  local name="$1"
  if [[ -z "${!name:-}" ]]; then
    echo "MISSING  $name"
    fail=1
  else
    local val="${!name}"
    local preview="$val"
    if [[ ${#val} -gt 56 ]]; then
      preview="${val:0:56}…"
    fi
    echo "OK       $name=$preview"
  fi
}

need_secret() {
  local name="$1"
  if [[ -z "${!name:-}" ]]; then
    echo "MISSING  $name"
    fail=1
  else
    echo "OK       $name=(set)"
  fi
}

warn() {
  local msg="$1"
  echo "WARN     $msg"
}

soft() {
  local name="$1"
  local hint="$2"
  if [[ -z "${!name:-}" ]]; then
    echo "OPTIONAL $name  ($hint)"
  else
    echo "OK       $name"
  fi
}

echo "=== Railway (API) — export these in the shell to dry-run, or check Railway Variables UI ==="
if [[ -z "${ENV:-}" ]]; then
  echo "MISSING  ENV (set ENV=production)"
  fail=1
else
  env_lower="$(printf '%s' "$ENV" | tr '[:upper:]' '[:lower:]')"
  if [[ "$env_lower" != "production" && "$env_lower" != "prod" ]]; then
    echo "BAD      ENV=$ENV (expected production or prod)"
    fail=1
  else
    echo "OK       ENV=$ENV"
  fi
fi

need CORS_ORIGINS
if [[ -n "${CORS_ORIGINS:-}" && "$CORS_ORIGINS" == *"*"* ]]; then
  echo "BAD      CORS_ORIGINS must not contain '*' in production"
  fail=1
fi

need_secret RESEND_API_KEY

need RESEND_FROM_EMAIL
if [[ -n "${RESEND_FROM_EMAIL:-}" ]]; then
  from_lower="$(printf '%s' "$RESEND_FROM_EMAIL" | tr '[:upper:]' '[:lower:]')"
  if [[ "$from_lower" == *"onboarding@resend.dev"* ]]; then
    echo "BAD      RESEND_FROM_EMAIL uses sandbox sender onboarding@resend.dev — set Baseline <noreply@hdbaseline.com>"
    fail=1
  elif [[ "$from_lower" == *"baseline.app"* ]]; then
    echo "BAD      RESEND_FROM_EMAIL uses unverified domain baseline.app — set Baseline <noreply@hdbaseline.com>"
    fail=1
  fi
fi

need FRONTEND_BASE_URL
if [[ -n "${FRONTEND_BASE_URL:-}" ]]; then
  fb_lower="$(printf '%s' "$FRONTEND_BASE_URL" | tr '[:upper:]' '[:lower:]')"
  if [[ "$fb_lower" == *"127.0.0.1"* || "$fb_lower" == *"localhost"* ]]; then
    echo "BAD      FRONTEND_BASE_URL points at localhost — set https://hdbaseline.com"
    fail=1
  elif [[ "$fb_lower" == *"vercel.app"* ]]; then
    warn "FRONTEND_BASE_URL points at vercel.app — prefer https://hdbaseline.com"
  fi
fi

if [[ -n "${SEED_DEV_USERS:-}" ]]; then
  seed_lower="$(printf '%s' "$SEED_DEV_USERS" | tr '[:upper:]' '[:lower:]')"
  if [[ "$seed_lower" == "true" ]]; then
    echo "BAD      SEED_DEV_USERS=true is forbidden in production"
    fail=1
  else
    echo "OK       SEED_DEV_USERS=$SEED_DEV_USERS"
  fi
else
  echo "OK       SEED_DEV_USERS=(unset, defaults to false)"
fi

if [[ -n "${BETA_FULL_ACCESS:-}" ]]; then
  beta_lower="$(printf '%s' "$BETA_FULL_ACCESS" | tr '[:upper:]' '[:lower:]')"
  if [[ "$beta_lower" == "true" ]]; then
    echo "OK       BETA_FULL_ACCESS=true (early-access Pro unlocked; new signups stored as free)"
  else
    echo "OK       BETA_FULL_ACCESS=$BETA_FULL_ACCESS (stored Free/Pro tiers enforced)"
  fi
else
  echo "OK       BETA_FULL_ACCESS=(unset, defaults to true for early-access Pro)"
fi

soft DATABASE_URL "empty = SQLite; set for Postgres"
soft SQLITE_PATH "use /data/hd_biohack.db with a Railway volume at /data"
if [[ -n "${NOMINATIM_USER_AGENT:-}" ]]; then
  ua_lower="$(printf '%s' "$NOMINATIM_USER_AGENT" | tr '[:upper:]' '[:lower:]')"
  if [[ "$ua_lower" == *"example.com"* || "$ua_lower" == *"local-dev"* ]]; then
    warn "NOMINATIM_USER_AGENT uses placeholder value — set e.g. Baseline/1.0 (baselineapp@proton.me)"
  else
    echo "OK       NOMINATIM_USER_AGENT=(set)"
  fi
else
  soft NOMINATIM_USER_AGENT "set a real contact UA for Nominatim, e.g. Baseline/1.0 (baselineapp@proton.me)"
fi
soft ENFORCE_PAYWALL "false until paywall is real"
soft LLM_API_KEY "deterministic protocols work without it"
soft SUPABASE_URL "Google OAuth stub"
soft SUPABASE_ANON_KEY "Google OAuth stub"

echo
echo "=== Vercel (frontend) ==="
need NEXT_PUBLIC_API_URL
if [[ -n "${NEXT_PUBLIC_API_URL:-}" ]]; then
  if [[ "$NEXT_PUBLIC_API_URL" == *"127.0.0.1"* ]] || [[ "$NEXT_PUBLIC_API_URL" == *"localhost"* ]]; then
    echo "BAD      NEXT_PUBLIC_API_URL points at localhost — remote browsers cannot reach it"
    fail=1
  elif [[ "$NEXT_PUBLIC_API_URL" == /api/backend* ]]; then
    echo "BAD      NEXT_PUBLIC_API_URL=/api/backend needs a local Next rewrite — use the Railway HTTPS URL in production"
    fail=1
  fi
fi
soft NEXT_PUBLIC_ENFORCE_PAYWALL "false until Stripe is wired"
soft NEXT_PUBLIC_SHOW_DEV_CONTROLS "must be unset/false for real users"

echo
if [[ "$fail" -ne 0 ]]; then
  echo "Result: FAIL — fix MISSING/BAD before inviting users. See DEPLOY.md."
  exit 1
fi
echo "Result: PASS (required vars present). Review WARN/OPTIONAL items before go-live."
exit 0
