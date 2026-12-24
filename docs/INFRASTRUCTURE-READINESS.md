# NOVA infrastructure readiness

Status: local foundation prepared; production services intentionally inactive.

## Current topology

    Public visitors
        |
        v
    GitHub Pages — static Next.js frontend
        |
        |  (no database or API connection)
        v
    Local development only
        |
        +-- Docker Compose
              |
              +-- PostgreSQL 17
                    +-- catalog
                    +-- product media provenance
                    +-- exact device models
                    +-- evidence-backed compatibility

The frontend remains independently deployable to GitHub Pages. The database is a local developer service and is not reachable from the public site.

## Architecture decisions

| Concern | Prepared baseline | Production decision |
|---|---|---|
| Frontend | Existing Next.js static export | Keep independent from backend deployment |
| Database | Standard PostgreSQL 17 container for local development | Select managed PostgreSQL or self-hosted PostgreSQL |
| API runtime | Existing typed service contracts only | Select runtime/framework in a separate implementation decision |
| Media | Existing local asset/provenance workflow | Select S3-compatible object storage and CDN |
| Secrets | Ignored local .env pattern | Host secret manager; never expose privileged values to the browser |
| Deployments | GitHub Actions for static frontend checks/deploy | Separate backend and migration pipeline with approvals |
| Observability | Not activated | Structured logs, metrics, tracing, uptime and alerting |
| Recovery | Local named volume only | Encrypted backups, retention, restore drills and recovery objectives |

## Database model

The first migration creates only the catalog domain:

- products: stable slug/SKU, brand, category and publication state.
- product_media: source URL, storage key, alt text and verification status.
- device_models: manufacturer and exact model identifiers.
- accessory_compatibility: relationship status and evidence fields. A relationship cannot be marked verified without an evidence URL and review timestamp.

The migration is intentionally not seeded with assumed products or guessed compatibility. Importing the existing reviewed catalog is a separate, auditable data migration.

## Security boundaries

1. Compose binds PostgreSQL to loopback only.
2. Credentials are supplied from a local ignored .env; no production secret is committed.
3. No database URL or privileged key is added to NEXT_PUBLIC_*.
4. The GitHub Pages build does not install a database client or open a database connection.
5. The migration contains no customer or transactional tables.
6. Never expose PostgreSQL directly to the internet; production access must be private-network-only.
7. Production requires TLS, least-privilege roles, managed secrets, migration approvals, backup/restore drills and monitoring.

## Cloud and self-hosted portability

The baseline deliberately avoids a provider-specific database API. The same PostgreSQL migrations can be applied to a managed PostgreSQL service or a self-hosted PostgreSQL instance. The future media layer should use an S3-compatible interface so the bucket provider can change without rewriting product-domain code.

A production API should be deployed as a separate service behind HTTPS and should implement the interfaces in API-CONTRACTS.md. The API runtime, identity provider, payment provider, hosting vendor and production object-storage provider are not selected or provisioned by this change.

## Activation checklist

Before production use, complete all of the following:

- [ ] Owner selects managed cloud or self-hosted hosting for the API and database.
- [ ] Select API runtime and implement the existing service contracts.
- [ ] Provision private PostgreSQL, separate least-privilege roles and managed credentials.
- [ ] Configure S3-compatible object storage, private upload flow, CDN and lifecycle rules.
- [ ] Add reviewed catalog import and migration rollback procedures.
- [ ] Add staging environment and isolated test data.
- [ ] Add backup retention, restore testing, monitoring, alerting and incident response.
- [ ] Complete security review, privacy/legal review and production-readiness approval.
- [ ] Only in a later approved phase, add identity, checkout, orders and payment integrations.

## Local verification

The infrastructure-config GitHub Actions workflow validates Compose configuration and applies the catalog migration to an ephemeral PostgreSQL container. This validates the local foundation; it is not evidence of production deployment.
