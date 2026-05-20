# Supplier Access Registry

Last updated: 2026-05-20

This document tracks supplier integration endpoints and where credentials should be configured.

## Security Rule

- Do not commit **plaintext** usernames/passwords/API keys to git.
- **AGcrypto encrypted vault:** `secrets/agcrypto/suppliers.env` (dotenvx) — safe to commit; private key stays in `secrets/agcrypto/.env.keys` (gitignored) and GitHub Actions secret `DOTENV_PRIVATE_KEY_SUPPLIERSDEVELOPMENT`.
- Load locally: `bash scripts/load-agcrypto-secrets.sh`
- Rotate credentials immediately if they were ever shared in plain text outside secure channels.

## Sletat

- Reference: <https://wiki.sletat.ru/w/Шлюз_поиска_туров_(json)>
- Access model in project:
  - `SLETAT_API_MODE=gateway` with `SLETAT_API_URL` (+ optional `SLETAT_API_KEY`)
  - or `SLETAT_API_MODE=module` with `SLETAT_MODULE_BASE_URL`
- Credentials location: `.env` / deployment secret store (`SLETAT_*` vars)

## Gepard (Sansejour)

- Integration instruction: <https://drive.google.com/file/d/1jWF4KEanRZPrfJ8j_3QEJqk4TKDr6BM5/view?usp=sharing>
- Service URL: <https://gepard.sansejour.com/sws/>
- Documentation: <http://b2bdocs.sansejour.com/SejourWebServiceDocumentation/>
- Adapter: `libs/providers/src/adapters/gepard/gepard.provider.ts`
- Flow: `Login` → `GetHotelListDSForAll` (hotel catalog DataSet)
- Env: `GEPARD_API_URL`, `GEPARD_LOGIN`, `GEPARD_PASSWORD`, `GEPARD_DATABASE_NAME`, `GEPARD_DEFAULT_REGION`
- **Database name** (from Gepard B2B login dropdown): `GEPARDSEJOUR2026` or `GEPARDSEJOUR2025` — required for SOAP `Login`
- **Region filter**: leave `GEPARD_DEFAULT_REGION` empty for full web catalog; `AYT` may return zero hotels for some accounts
- Ingest: `POST /api/v1/ingestion/sync` with `{ "provider": "GEPARD" }`

## Rocket

- Reference: <https://www.postman.com/san-sejour-team/sejour-web-service/overview?sideView=agentMode>
- Same Sejour SOAP services as Gepard; separate credentials/DB
- Adapter: `libs/providers/src/adapters/rocket/rocket.provider.ts`
- Env: `ROCKET_SWS_BASE_URL` (SOAP base), `ROCKET_LOGIN`, `ROCKET_PASSWORD`, `ROCKET_DATABASE_NAME`, `ROCKET_DEFAULT_REGION`
- `ROCKET_API_URL` is documentation-only (Postman); not used as HTTP endpoint
- Ingest: `{ "provider": "ROCKET" }`
