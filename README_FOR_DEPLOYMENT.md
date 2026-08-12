# SAAC Internship Assessment Centre 2026

A Node.js web assessment portal for SAAC internship screening.

## No coding required for normal use

Deploy the repository to Render. The included `render.yaml` configures the service.

Admin:
`/admin`

Candidate:
Generated individually by the Admin Dashboard.

Health:
`/health`

## Required environment variables

- `ADMIN_USER`
- `ADMIN_PASSWORD`
- `ADMIN_TOKEN`

## Important

For production candidate data, use persistent storage/database. The included JSON store is suitable for a controlled pilot but should be upgraded before large-scale use.
