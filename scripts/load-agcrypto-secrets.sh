#!/usr/bin/env bash
# Merge encrypted AGcrypto supplier secrets into project .env (requires secrets/agcrypto/.env.keys)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

VAULT="$ROOT/secrets/agcrypto/suppliers.env"
KEYS="$ROOT/secrets/agcrypto/.env.keys"

if [[ ! -f "$VAULT" ]]; then
  echo "Missing $VAULT — run dotenvx encrypt in secrets/agcrypto/" >&2
  exit 1
fi

if [[ ! -f "$KEYS" ]]; then
  echo "Missing $KEYS — copy DOTENV_PRIVATE_KEY from GitHub Secrets or regenerate encrypt locally." >&2
  exit 1
fi

TMP="$(mktemp)"
npx @dotenvx/dotenvx decrypt -f "$VAULT" --stdout > "$TMP"

touch .env
while IFS= read -r line || [[ -n "$line" ]]; do
  [[ "$line" =~ ^# ]] && continue
  [[ -z "$line" ]] && continue
  key="${line%%=*}"
  val="${line#*=}"
  if grep -q "^${key}=" .env 2>/dev/null; then
    if [[ "$(uname)" == Darwin ]]; then
      sed -i '' "s|^${key}=.*|${key}=${val}|" .env
    else
      sed -i "s|^${key}=.*|${key}=${val}|" .env
    fi
  else
    echo "${key}=${val}" >> .env
  fi
done < "$TMP"
rm -f "$TMP"

echo "Merged AGcrypto supplier secrets into .env"
