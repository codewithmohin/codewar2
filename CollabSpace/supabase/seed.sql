-- CollabSpace demo seed
-- The app ships with browser-only demo data, so no seed is needed to preview the UI.
-- For a real Supabase project, sign up through /login first. The auth trigger creates your profile.
-- Then run this block from an authenticated SQL context (or adapt it to your admin workflow).
-- It creates one workspace + one project + two tasks owned by the current signed-in user.

insert into public.workspaces (name, slug, owner_id)
select 'Northstar Studio', 'northstar-studio', auth.uid()
where auth.uid() is not null
on conflict (slug) do nothing;

insert into public.workspace_members (workspace_id, user_id, role)
select id, auth.uid(), 'owner'
from public.workspaces
where slug = 'northstar-studio'
  and auth.uid() is not null
on conflict (workspace_id, user_id) do update set role = 'owner';

insert into public.projects (workspace_id, name, description, key, color)
select id,
       'Website refresh',
       'A focused launch workspace for the new marketing site and onboarding flow.',
       'WEB',
       '#111111'
from public.workspaces
where slug = 'northstar-studio'
  and auth.uid() is not null
on conflict (workspace_id, key) do nothing;

insert into public.tasks (project_id, title, description, status, priority, assignee_id, deadline, position)
select p.id,
       'Finalize homepage content',
       'Lock the headline, proof points, and final CTA copy before design handoff.',
       'in_progress',
       'high',
       auth.uid(),
       now() + interval '2 days',
       1
from public.projects p
where p.key = 'WEB' and auth.uid() is not null
and not exists (select 1 from public.tasks t where t.project_id = p.id and t.title = 'Finalize homepage content');

insert into public.tasks (project_id, title, description, status, priority, assignee_id, deadline, position)
select p.id,
       'QA onboarding checklist',
       'Walk through the signed-in onboarding flow and record edge cases.',
       'review',
       'medium',
       auth.uid(),
       now() + interval '18 hours',
       1
from public.projects p
where p.key = 'WEB' and auth.uid() is not null
and not exists (select 1 from public.tasks t where t.project_id = p.id and t.title = 'QA onboarding checklist');
