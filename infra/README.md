# NOVA local infrastructure

This folder contains a local development foundation, not a deployed backend.

## Requirements

- Docker Engine
- Docker Compose v2

## Start PostgreSQL locally

From the repository root:

    cp .env.example .env
    # Edit .env and replace the local-only password.
    docker compose --env-file .env -f infra/compose.yaml up -d --wait db

The database is exposed only on 127.0.0.1 (default port 55432). Its data is kept in the named Docker volume nova-postgres-data.

Apply the initial catalog migration:

    docker compose --env-file .env -f infra/compose.yaml exec -T db sh -lc 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < infra/migrations/0001_catalog_core.sql

Check readiness:

    docker compose --env-file .env -f infra/compose.yaml exec db sh -lc 'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"'

Stop the service without deleting data:

    docker compose --env-file .env -f infra/compose.yaml down

To intentionally delete the local database volume as well, use down -v. This is destructive.

## Scope of the initial schema

- Product records and publication state
- Product media provenance and verification state
- Exact device model registry
- Accessory compatibility relationships with evidence required for a verified status

There are deliberately no customer, credential, session, cart, order, inventory, checkout or payment tables.

## Portability and safety

- PostgreSQL is used as a standard relational database; no provider-specific database SDK is introduced.
- The Compose port is bound to loopback, not a public interface.
- The committed .env.example contains disposable local-development values only. Keep real credentials in an ignored local .env file or the selected host's secret manager.
- Do not use the example password outside disposable local development.
- The frontend remains a static Next.js export and does not connect to this database.
- Production hosting, API runtime, object storage, backups, TLS, monitoring and secrets management remain provider-neutral decisions. They must be configured and reviewed before any public deployment.


## Backend foundation migration workflow

The version-controlled migration chain is in `infra/migrations/`. The initial catalog migration and the two security/visibility migrations were already recorded by the connected Supabase project; their exact SQL was recovered into Git so local CI can reproduce the deployed history. The commerce foundation migration is additive and is not applied to the connected Supabase project by this PR.

For isolated local verification, run:

```sh
docker compose --env-file .env.example -f infra/compose.yaml up -d --wait db
docker compose --env-file .env.example -f infra/compose.yaml exec -T db sh -lc 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < infra/tests/bootstrap.sql
for migration in infra/migrations/*.sql; do
  docker compose --env-file .env.example -f infra/compose.yaml exec -T db sh -lc 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$migration"
done
docker compose --env-file .env.example -f infra/compose.yaml exec -T db sh -lc 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < infra/tests/phase1.sql
docker compose --env-file .env.example -f infra/compose.yaml down -v
```

The local bootstrap file creates only disposable Supabase-compatible roles/auth shims for testing. Test fixtures run inside a transaction and are rolled back. Never run the test bootstrap against a shared or production database.

The current Supabase project is treated as development/integration only. Do not apply the new commerce migration remotely until an isolated staging target, backup/restore plan and migration approval are available.
