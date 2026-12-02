# Security Policy

## Reporting a vulnerability

Please **do not** open a public issue for security problems.

Report vulnerabilities privately using GitHub's
**Security → Report a vulnerability** (private security advisory) on this
repository. Include:

- a description of the issue and its impact,
- steps to reproduce or a proof of concept,
- any suggested fix.

We aim to acknowledge reports within 7 days. This is a volunteer-run project,
so please be patient; we will keep you updated and credit you (if you want)
once a fix is released.

## Scope

In scope: this repository's code, the database schema and Row Level Security
policies in `supabase/migrations`, and the API routes in `src/app/api`.

Out of scope: third-party services (Supabase, Vercel) and self-hosted
deployments that changed the code or configuration.

## Design notes

- Screenshots are processed in the browser and never uploaded.
- The app uses only the public Supabase anon key; it never uses a service-role key.
- Other users' data is only reachable through the `get_discovery_candidates`
  function, which returns public matching fields for opted-in users to callers
  who are themselves opted in.
