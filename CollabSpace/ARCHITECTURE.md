# CollabSpace architecture

## Runtime

```text
Browser
  ├─ Next.js App Router UI
  ├─ Supabase browser client (Auth / Realtime / Storage)
  └─ Route Handler requests
        │
        ▼
   Next.js server
        │
        ▼
 Supabase PostgREST / Auth
        │
        ▼
   PostgreSQL + RLS
```

Realtime is an update transport, not the source of truth. The server-rendered project payload and database queries remain authoritative.

## Auth/session boundary

`lib/supabase/client.ts` creates the browser client.

`lib/supabase/server.ts` creates the server client for Server Components and Route Handlers.

`proxy.ts` delegates to `lib/supabase/proxy.ts` to refresh the cookie-backed session using Supabase Auth claims.

## Authorization boundary

Every mutation has both layers:

1. Route-level checks for authentication, project/task lookup, workspace membership, role, and payload validation.
2. PostgreSQL RLS policies as the final authorization boundary.

The client never supplies or controls a role.

## Concurrency boundary

```text
Edit opens task at v12
      │
      ├── local draft retained
      │
      ├── realtime update arrives → task is now v13
      │
      └── save sends expectedVersion=12
                     │
                     ▼
           update_task_with_version
                     │
                     ├── WHERE version=12 → zero rows
                     │
                     └── return latest task + conflict
```

No stale write reaches the database as a successful overwrite.

## Presence

Presence is ephemeral and scoped to a project channel. Payloads contain user identity, task ID, and activity (`idle`, `viewing`, `editing`). It is not stored as application data.

## Storage

Objects live in a private Supabase bucket with workspace-scoped paths. Metadata lives in `attachments`; the binary remains in Storage. Short-lived signed URLs are created only when a user opens a file.
