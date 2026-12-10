-- HUMAN API schema — run once in the Supabase SQL editor.
-- Also: enable anonymous sign-ins (Authentication → Providers) and check auth rate limits.

create table people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  give text not null check (give in ('Design','Frontend','Backend','AI','Marketing','Pitching','User testing','Korean')),
  need text not null check (need in ('Design','Frontend','Backend','AI','Marketing','Pitching','User testing','Korean')),
  is_sample boolean not null default false,
  check (give <> need)
);
create table contacts (
  person_id uuid primary key references people(id) on delete cascade,
  contact text not null check (char_length(contact) between 3 and 100)
);
create table loop_commits (
  a uuid not null, b uuid not null, c uuid not null,
  person_id uuid not null references people(id) on delete cascade,
  primary key (a, b, c, person_id),
  check (person_id in (a, b, c))
);

-- a helps b, b helps c, c helps a. Each loop appears once.
create view loops with (security_invoker = true) as
select a.id as a, b.id as b, c.id as c
from people a
join people b on b.need = a.give and b.is_sample = a.is_sample
join people c on c.need = b.give and c.is_sample = a.is_sample
where a.need = c.give and a.id < b.id and a.id < c.id;

alter table people enable row level security;
alter table contacts enable row level security;
alter table loop_commits enable row level security;

grant select on people, loops, loop_commits to anon, authenticated;
grant insert on people, loop_commits to authenticated;
grant select, insert on contacts to authenticated;

create policy people_read on people for select using (true);
create policy people_join on people for insert to authenticated
  with check (user_id = auth.uid() and not is_sample);

create policy commits_read on loop_commits for select using (true);
create policy commits_own on loop_commits for insert to authenticated with check (
  exists (select 1 from people p where p.id = person_id and p.user_id = auth.uid())
  and exists (select 1 from loops l where l.a = loop_commits.a and l.b = loop_commits.b and l.c = loop_commits.c)
);

create policy contact_add on contacts for insert to authenticated with check (
  exists (select 1 from people p where p.id = person_id and p.user_id = auth.uid())
);
-- Own contact, or a loop-mate's once all three tapped "I'm in"
create policy contact_read on contacts for select to authenticated using (
  exists (select 1 from people p where p.id = contacts.person_id and p.user_id = auth.uid())
  or exists (
    select 1 from loop_commits lc
    join people me on me.user_id = auth.uid() and me.id in (lc.a, lc.b, lc.c)
    where contacts.person_id in (lc.a, lc.b, lc.c)
    group by lc.a, lc.b, lc.c
    having count(*) = 3
  )
);

alter publication supabase_realtime add table people, loop_commits;

insert into people (user_id, name, give, need, is_sample) values
  (null, 'Sample Mina', 'Design', 'Backend', true),
  (null, 'Sample Joon', 'Backend', 'Marketing', true),
  (null, 'Sample Lee', 'Marketing', 'Design', true);
