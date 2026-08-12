# SAAC Internship Assessment Centre — Production-Ready Deployment Package

This package adds a server-side layer to the SAAC assessment:
- Candidate-specific assessment tokens
- Admin login
- Admin dashboard
- Candidate link generation
- Server-side persistence of candidate status, stage and scores
- Sequential section gating
- Health endpoint
- Static candidate assessment interface
- Local JSON database (`data/assessments.json`) with no third-party database dependency

## Run locally
Requires Node.js 18+.

```bash
npm start
```

Open:
- Candidate: http://localhost:3000/
- Admin: http://localhost:3000/admin
- Health: http://localhost:3000/health

Default admin credentials are:
- username: `admin`
- password: `ChangeThisImmediately!`

**Change these before deployment** using environment variables:
- `ADMIN_USER`
- `ADMIN_PASSWORD`
- `ADMIN_TOKEN`

Example:
`ADMIN_USER=saacadmin ADMIN_PASSWORD='your-long-password' ADMIN_TOKEN='random-long-secret' npm start`

## Deploy
This is a Node web service, not just a static site. Deploy the whole folder to a Node-compatible HTTPS host.

Start command:
`npm start`

Recommended environment variables:
- `ADMIN_USER`
- `ADMIN_PASSWORD`
- `ADMIN_TOKEN`

For production, use a managed database instead of the JSON file if you expect significant concurrent usage.

## Important production hardening
Before using for high-stakes recruitment:
1. Add a managed database.
2. Hash admin passwords rather than storing environment plaintext.
3. Add HTTPS-only cookies/session authentication.
4. Add CSRF protection/rate limiting.
5. Add candidate identity verification and attempt locking.
6. Store audio securely if recording is enabled.
7. Obtain explicit recording/privacy consent.
8. Add server-side authoritative timing.
9. Add robust speech scoring and human review.
10. Add audit logs and export to CSV/XLSX.
11. Add practical Excel-file upload/testing.
12. Conduct a privacy/legal review for the jurisdictions where candidates are assessed.

The current communication scoring is a prototype heuristic and should not be treated as a validated psychometric or employment-selection instrument.
