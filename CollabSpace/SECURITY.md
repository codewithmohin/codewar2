# Security / credential handling

## Environment variables

Only these environment variables are expected by the application:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

These are intentionally client-safe Supabase values. Never put a Supabase `service_role` key, secret key, database password, JWT signing secret, SMTP password, storage secret, or other private credential in a `NEXT_PUBLIC_*` variable.

## Local secrets

Use `.env.local` for real local values. It is ignored by Git. `.env`, `.env.*`, private key/certificate files, credential JSON files, and local tooling state are also ignored.

## Before pushing

Run:

```bash
git status --short
git grep -n -I -E 'service_role|SUPABASE_SERVICE_ROLE|sb_secret_|BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|JWT_SECRET|DATABASE_URL=.*://[^ ]+:[^ ]+@' -- . ':!*.lock'
```

The command should return no application credentials. If a secret has ever been committed, removing it from the current working tree is not enough: rotate/revoke it at the provider and remove it from Git history.

## Supabase

The browser uses the publishable key only. Authorization must be enforced with authenticated sessions, workspace membership, and PostgreSQL RLS. Never ship the Supabase service-role or secret key to the browser.
