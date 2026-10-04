# CollabSpace

A calm, real-time project workspace built for collaborative tasks without silent concurrent-edit overwrites.

## Product loop

`Login / Sign up → Dashboard → Project → Board / List / Timeline / Activity → Task detail → Edit / Comment / File → Realtime sync → 409 conflict resolver`

## Stack

- Next.js 16 App Router + TypeScript
- React 19
- Tailwind CSS 4
- Supabase Auth, PostgreSQL, Realtime, and Storage
- Next.js Route Handlers for mutations
- No separate backend server

The repository uses `proxy.ts`, which is the Next.js 16 convention for request-time session refresh. Supabase SSR uses `@supabase/ssr` with cookie-based browser/server clients.

## Included

- Landing page and secure login/sign-up screen
- Demo mode with realistic project/task/activity data when Supabase env vars are missing
- Dashboard metrics: active projects, total tasks, completed, overdue, completion rate, activity, upcoming work
- Project board with Todo / In progress / Review / Done
- List, Timeline, and Activity tabs
- Task detail drawer with description, status, priority, assignee, deadline, comments, attachments, presence, save state, and version
- Task creation, update, deletion, comments, and attachment metadata route handlers
- Supabase Storage upload flow using a private `project-files` bucket
- Realtime Postgres Changes for tasks, comments, attachments, and activity logs
- Supabase Realtime Presence for viewing/editing state
- PostgreSQL optimistic concurrency control using integer `version`
- HTTP 409 conflict response with latest task state
- Conflict resolver: Keep Mine / Keep Latest / Merge Changes
- Same-field conflicts stay explicit and require a choice before merge
- Reconnect path uses a server refresh to re-read authoritative PostgreSQL state
- RLS policies for all application tables
- Workspace-membership authorization on database and API layers
- Activity history via database triggers with JSONB metadata

## Run locally

### 1. Install

```bash
npm install
```

### 2. Demo mode

Do nothing else. Without Supabase environment variables, the app runs with local demo data:

```bash
npm run dev
```

Open `http://localhost:3000` and use **Explore the demo**.

Demo mode deliberately does not claim that writes were persisted. Edits/comments/uploads are local browser state only.

### 3. Supabase mode

Create a Supabase project, then add `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Apply `supabase/migrations/202610040001_collabspace.sql` using your normal Supabase migration flow.

Optional sample data is in `supabase/seed.sql`. It assumes an authenticated SQL context and creates a `Northstar Studio` workspace, `Website refresh` project, and two sample tasks for `auth.uid()`.

Run:

```bash
npm run dev
```

### 4. Auth configuration

The default login flow uses email + password. Configure email auth in Supabase as desired for your deployment. The `profiles` row is created automatically by the `auth.users` trigger in the migration.

### 5. Storage

The migration creates a private bucket named `project-files` and policies that authorize access by the first path segment (the workspace UUID). The app uploads to:

```text
workspace_id/project_id/random-file-name
```

Signed URLs are created client-side for short-lived access to private objects.

### 6. Realtime

The migration adds these tables to the `supabase_realtime` publication:

- `tasks`
- `comments`
- `attachments`
- `activity_logs`

It also sets `REPLICA IDENTITY FULL` on the realtime tables. Supabase Presence is used on project-scoped channels and is intentionally not persisted in application tables.

## Concurrency / conflict-safe editing

Every task has `version integer`.

The edit drawer captures the current version as `expectedVersion` and sends the draft to:

```text
PATCH /api/tasks/:taskId
```

The route validates authentication, workspace membership, role, input, and assignee membership, then calls:

```text
update_task_with_version(...)
```

The PostgreSQL function performs the compare-and-swap update:

```sql
UPDATE tasks
SET ...,
    version = version + 1,
    updated_at = now(),
    updated_by = auth.uid()
WHERE id = p_task_id
  AND version = p_expected_version;
```

A database trigger additionally rejects direct task updates unless the transaction-local expected-version guard is present. That keeps the concurrency contract inside PostgreSQL rather than relying only on frontend behavior.

On mismatch the RPC returns the latest task. The route converts that into:

```http
409 Conflict
```

with:

```json
{
  "ok": false,
  "error": "This task changed while you were editing.",
  "code": "VERSION_CONFLICT",
  "latestTask": {}
}
```

The UI compares the original task, the user's draft, and the latest task. Fields changed on only one side merge automatically. Fields changed differently on both sides remain explicit and require a Mine/Latest choice.

### Manual two-user demo

1. Create two Supabase users.
2. Add both to the same workspace.
3. Open the same task in two browser profiles.
4. User A edits and saves — the task moves from `vN` to `vN+1`.
5. User B saves their older `vN` draft — the database rejects it and the UI displays the conflict resolver.
6. Choose **Keep Mine**, **Keep Latest**, or select same-field choices and **Merge Changes**.

The key requirement is satisfied by the database guard: a stale update is never silently written over a newer task.

## Route handlers

```text
POST   /api/workspaces
POST   /api/projects
POST   /api/tasks
PATCH  /api/tasks/:taskId
DELETE /api/tasks/:taskId
POST   /api/comments
POST   /api/attachments
DELETE /api/attachments
```

Each mutation authenticates the request, validates payloads, checks workspace/project/task access, and returns structured JSON.

## Project routes

```text
/
/login
/dashboard
/project/[projectId]
/project/[projectId]/board
/project/[projectId]/tasks/[taskId]
```

## Security notes

- No service-role or secret key is used in browser code.
- Authorization is membership-based and enforced by PostgreSQL RLS as well as route handlers.
- Viewer members can read but cannot mutate projects/tasks/comments/attachments.
- Profile visibility is limited to users in a shared workspace.
- Private Storage policies derive workspace access from object paths.
- Authorization never trusts a client-supplied role.
- The version-safe task update function derives `updated_by` from `auth.uid()`.

## Validation

Because package-registry access can be unavailable in restricted build environments, this repository is shipped with pinned dependency versions and can be verified in a normal Node/npm environment with:

```bash
npm install
npm run typecheck
npm run build
```

## Structure

```text
app/
  api/                 # Route Handlers
  auth/callback/       # Supabase PKCE callback
  dashboard/
  login/
  project/             # Project + board + task routes
  globals.css
  layout.tsx
  page.tsx
components/
  app-shell.tsx
  dashboard-view.tsx
  project-workspace.tsx
  ui.tsx
lib/
  api.ts
  config.ts
  data.ts
  demo-data.ts
  types.ts
  utils.ts
  validators.ts
  supabase/
    client.ts
    server.ts
    proxy.ts
supabase/
  migrations/          # Schema, RLS, RPC, Storage, Realtime, triggers
  seed.sql
proxy.ts
.env.example
```


## Verification in this build environment

The source tree was checked with TypeScript/TSX transpilation and static repository checks. The package registry was unavailable from the build environment, so `npm install` and a production Next.js build could not be executed here. After extracting locally, run `npm install`, `npm run typecheck`, and `npm run build` before deployment.

## Demo flow

The fastest way to demonstrate the product is:

`Dashboard → Project → Board/List/Timeline/Activity → Task → Edit/Comment/File → Realtime → Conflict resolver`

On the dashboard, **How it works** explains this loop in five steps. Every sample project card opens its own project view, and every upcoming task opens the real task-detail route. On small screens the left navigation becomes a drawer, boards use responsive columns, list view becomes task cards, and task detail becomes a bottom sheet.

