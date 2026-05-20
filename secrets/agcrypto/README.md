# AGcrypto supplier secrets (encrypted)

Supplier credentials for **Gepard** and **Rocket** are stored encrypted in this repo using [dotenvx](https://dotenvx.com/encryption).

## Files

| File            | In git?                | Purpose                                             |
| --------------- | ---------------------- | --------------------------------------------------- |
| `suppliers.env` | Yes (encrypted values) | Committed ciphertext + public key                   |
| `.env.keys`     | **Never**              | Private decryption key — local + GitHub Secret only |

## Local development

```bash
# Decrypt into stdout (or merge into root .env)
npx @dotenvx/dotenvx decrypt -f secrets/agcrypto/suppliers.env

# Run command with secrets injected
npx @dotenvx/dotenvx run -f secrets/agcrypto/suppliers.env -- npm run start:api:dev
```

## CI / deployment (GitHub Actions)

1. Copy the private key from `secrets/agcrypto/.env.keys` (one-time, from a secure machine).
2. In [AGcrypto/hotel-content-intelligence](https://github.com/AGcrypto/hotel-content-intelligence) → **Settings → Secrets and variables → Actions**, add:
   - `DOTENV_PRIVATE_KEY_SUPPLIERSDEVELOPMENT` = value from `.env.keys`

3. In workflow:

```yaml
- run: npx @dotenvx/dotenvx decrypt -f secrets/agcrypto/suppliers.env >> .env
  env:
    DOTENV_PRIVATE_KEY_SUPPLIERSDEVELOPMENT: ${{ secrets.DOTENV_PRIVATE_KEY_SUPPLIERSDEVELOPMENT }}
```

## Rotate / update credentials

```bash
# Edit plaintext locally (create suppliers.env.plain or decrypt first), then:
npx @dotenvx/dotenvx encrypt -f secrets/agcrypto/suppliers.env
git add secrets/agcrypto/suppliers.env
# Do not commit .env.keys
```

## Gepard reference

- SWS: `https://gepard.sansejour.com/sws/`
- Database: `GEPARDSEJOUR2026` (or `GEPARDSEJOUR2025` from B2B dropdown)
- Docs: http://b2bdocs.sansejour.com/SejourWebServiceDocumentation/
