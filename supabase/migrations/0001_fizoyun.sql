-- ФизОюн: Supabase маалымат базасы.
-- Supabase → SQL Editor ичинде бир жолу толугу менен иштет (же: supabase db push).
-- Коопсуздуктун негизги эрежелери:
--   * Ар бир таблицада RLS күйгүзүлгөн. anon жана authenticated ролдоруна укуктар бирден гана берилет.
--   * Колдонуучу өз ролун, статусун, email'ин өзгөртө албайт: profiles таблицасында ага аты, фамилиясы жана сүрөтү гана ачык.
--   * Ролду жана статусту admin_* функциялары гана өзгөртөт, жана алар адегенде is_admin() текшерет.
--   * Биринчи админди SQL Editor'дон гана дайындайсың (supabase/admin.sql).

-- ---------------------------------------------------------------- түрлөр
do $$ begin
  create type public.user_role as enum ('student', 'teacher', 'admin');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.access_status as enum ('pending', 'approved', 'rejected', 'suspended');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- таблицалар
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null default '' check (char_length(first_name) <= 60),
  last_name text not null default '' check (char_length(last_name) <= 60),
  email text not null default '',
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 500),
  role public.user_role not null default 'student',
  access_status public.access_status not null default 'pending',
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by uuid references auth.users (id) on delete set null
);
create index if not exists profiles_role_status on public.profiles (role, access_status);

-- Браузердеги толук прогресс (XP, жылдыздар, тапшырмалар). Төмөнкү таблицалар ушундан эсептелет.
create table if not exists public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}',
  xp integer not null default 0 check (xp >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_progress (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  topic_id integer not null check (topic_id between 1 and 68), -- сабактын номери
  completed boolean not null default false,
  progress integer not null default 0 check (progress between 0 and 100),
  test_ok integer,
  test_total integer,
  updated_at timestamptz not null default now(),
  unique (user_id, topic_id)
);

create table if not exists public.achievements (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  achievement text not null check (char_length(achievement) <= 40),
  earned_at timestamptz not null default now(),
  unique (user_id, achievement)
);

create table if not exists public.game_results (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  game text not null check (char_length(game) <= 40), -- 'lesson-12' (жылдыздар) же жалпы оюндун id'си (упай)
  score integer not null check (score >= 0),
  updated_at timestamptz not null default now(),
  unique (user_id, game)
);

create table if not exists public.laboratory_results (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  lab text not null check (char_length(lab) <= 40),
  tasks_done integer not null check (tasks_done >= 0),
  updated_at timestamptz not null default now(),
  unique (user_id, lab)
);

create table if not exists public.admin_logs (
  id bigint generated always as identity primary key,
  admin_id uuid references auth.users (id) on delete set null,
  target_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  created_at timestamptz not null default now()
);

-- Мугалимдин тапшырмасы: сабак (lesson) же өзүнүн тести (questions). questions туура жоопторду камтыйт,
-- ошондуктан окуучуга түз берилбейт: get_task() аларды тапшыргандан кийин гана көрсөтөт.
create table if not exists public.teacher_tasks (
  id bigint generated always as identity primary key,
  teacher_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  lesson integer check (lesson between 1 and 68),
  questions jsonb check (questions is null or (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) between 1 and 40)),
  due date,
  created_at timestamptz not null default now()
);

create table if not exists public.task_submissions (
  id bigint generated always as identity primary key,
  task_id bigint not null references public.teacher_tasks (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  answers jsonb not null,
  points jsonb not null, -- ар бир суроого 1, 0 же null (ачык суроо, мугалим текшерет)
  comment text not null default '' check (char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  unique (task_id, user_id)
);

create table if not exists public.teacher_materials (
  id bigint generated always as identity primary key,
  teacher_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  lesson integer check (lesson between 1 and 68),
  file_path text check (file_path is null or char_length(file_path) <= 300),
  file_name text check (file_name is null or char_length(file_name) <= 200),
  created_at timestamptz not null default now()
);

create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  n integer not null default 0,
  primary key (user_id, day)
);

-- ---------------------------------------------------------------- укуктун текшерүүлөрү
-- security definer: RLS'ти айланып өтүп, өз профилин гана окуйт (саясаттардын ичинде айлампа болбойт).
create or replace function public.my_role() returns public.user_role
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid()
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role in ('teacher', 'admin') from public.profiles where id = auth.uid()), false)
$$;
-- Корголгон мазмунга уруксат: мугалим, админ же уруксат алган окуучу.
create or replace function public.has_access() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role in ('teacher', 'admin') or access_status = 'approved' from public.profiles where id = auth.uid()), false)
$$;
-- Сервер (server/app.js) жана браузер үчүн: { role, status, access }.
create or replace function public.my_access() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('role', role, 'status', access_status,
    'access', role in ('teacher', 'admin') or access_status = 'approved') from public.profiles where id = auth.uid()),
    jsonb_build_object('role', null, 'status', null, 'access', false))
$$;
-- Ушул окуучуну мугалим/админ көрө алабы
create or replace function public.can_see_user(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select target = auth.uid() or public.is_admin()
    or (public.is_staff() and exists (select 1 from public.profiles where id = target and role = 'student'))
$$;

-- ---------------------------------------------------------------- жаңы колдонуучу
-- Каттоодо профиль ушул триггер менен гана түзүлөт: роль дайыма student, статус дайыма pending.
-- Браузер метаберилмелерге role же status жазса да, алар эске алынбайт.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, first_name, last_name, email)
  values (new.id,
    left(coalesce(trim(new.raw_user_meta_data ->> 'first_name'), ''), 60),
    left(coalesce(trim(new.raw_user_meta_data ->> 'last_name'), ''), 60),
    coalesce(new.email, ''));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_email_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end $$;
drop trigger if exists on_auth_user_email on auth.users;
create trigger on_auth_user_email after update of email on auth.users
  for each row execute function public.handle_email_change();

-- Экинчи коргоо: колдонуучунун ролдору (anon/authenticated) role, статус, email өзгөртө албайт,
-- атүгүл укуктар кийин жаңылыштык менен кеңейтилсе да. Админ функциялары бул белгини коёт.
create or replace function public.profiles_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated')
     and coalesce(current_setting('fizoyun.admin_op', true), '') <> 'on'
     and (new.role, new.access_status, new.email, new.approved_at, new.approved_by, new.id, new.created_at)
         is distinct from (old.role, old.access_status, old.email, old.approved_at, old.approved_by, old.id, old.created_at) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.profiles_guard();

-- ---------------------------------------------------------------- RLS жана укуктар
alter table public.profiles enable row level security;
alter table public.user_state enable row level security;
alter table public.user_progress enable row level security;
alter table public.achievements enable row level security;
alter table public.game_results enable row level security;
alter table public.laboratory_results enable row level security;
alter table public.admin_logs enable row level security;
alter table public.teacher_tasks enable row level security;
alter table public.task_submissions enable row level security;
alter table public.teacher_materials enable row level security;
alter table public.ai_usage enable row level security;

-- Supabase жаңы таблицаларга демейки боюнча бардык укуктарды берет. Алгач баарын алып, анан керектүүсүн гана беребиз.
revoke all on public.profiles, public.user_state, public.user_progress, public.achievements, public.game_results,
  public.laboratory_results, public.admin_logs, public.teacher_tasks, public.task_submissions, public.teacher_materials,
  public.ai_usage from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (first_name, last_name, avatar_url) on public.profiles to authenticated;
grant select on public.user_state, public.user_progress, public.achievements, public.game_results, public.laboratory_results to authenticated;
grant select on public.admin_logs to authenticated;
grant select (id, teacher_id, title, description, lesson, due, created_at) on public.teacher_tasks to authenticated;
grant insert (title, description, lesson, questions, due), update (title, description, lesson, questions, due), delete on public.teacher_tasks to authenticated;
grant select on public.task_submissions to authenticated;
grant select, delete on public.teacher_materials to authenticated;
grant insert (title, description, lesson, file_path, file_name) on public.teacher_materials to authenticated;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (public.can_see_user(id));
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['user_state', 'user_progress', 'achievements', 'game_results', 'laboratory_results'] loop
    execute format('drop policy if exists %1$s_select on public.%1$s', t);
    execute format('create policy %1$s_select on public.%1$s for select to authenticated using (public.can_see_user(user_id))', t);
  end loop;
end $$;

drop policy if exists admin_logs_select on public.admin_logs;
create policy admin_logs_select on public.admin_logs for select to authenticated using (public.is_admin());

drop policy if exists tasks_select on public.teacher_tasks;
create policy tasks_select on public.teacher_tasks for select to authenticated using (public.has_access());
drop policy if exists tasks_insert on public.teacher_tasks;
create policy tasks_insert on public.teacher_tasks for insert to authenticated with check (public.is_staff() and teacher_id = auth.uid());
drop policy if exists tasks_update on public.teacher_tasks;
create policy tasks_update on public.teacher_tasks for update to authenticated
  using (public.is_staff() and (teacher_id = auth.uid() or public.is_admin())) with check (public.is_staff());
drop policy if exists tasks_delete on public.teacher_tasks;
create policy tasks_delete on public.teacher_tasks for delete to authenticated using (public.is_staff() and (teacher_id = auth.uid() or public.is_admin()));

drop policy if exists subs_select on public.task_submissions;
create policy subs_select on public.task_submissions for select to authenticated using (user_id = auth.uid() or public.is_staff());

drop policy if exists materials_select on public.teacher_materials;
create policy materials_select on public.teacher_materials for select to authenticated using (public.has_access());
drop policy if exists materials_insert on public.teacher_materials;
create policy materials_insert on public.teacher_materials for insert to authenticated with check (public.is_staff() and teacher_id = auth.uid());
drop policy if exists materials_delete on public.teacher_materials;
create policy materials_delete on public.teacher_materials for delete to authenticated using (public.is_staff() and (teacher_id = auth.uid() or public.is_admin()));

-- ---------------------------------------------------------------- прогресс
-- Браузер толук прогрессти жөнөтөт. Ал маалыматтан сабактар, медалдар, оюндар жана лабораториялар эсептелет.
-- Эскертүү: прогрессти браузер эсептейт, ошондуктан XP мотивация үчүн. Баа коюуга мугалимдин тесттери колдонулат.
create or replace function public.sync_progress(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  n integer;
begin
  if uid is null then raise exception 'need_login' using errcode = '42501'; end if;
  if jsonb_typeof(p) <> 'object' or octet_length(p::text) > 200000 then raise exception 'bad_input' using errcode = '22023'; end if;
  if jsonb_typeof(p -> 'xp') <> 'number' or (p ->> 'xp')::numeric < 0 then raise exception 'bad_input' using errcode = '22023'; end if;

  insert into public.user_state (user_id, data, xp, updated_at)
  values (uid, p, least((p ->> 'xp')::numeric, 1000000)::integer, now())
  on conflict (user_id) do update set data = excluded.data, xp = excluded.xp, updated_at = now();

  -- сабактар: өтүлдү (40%), оюндун жылдыздары (ар бири 10%), тесттин эң жакшы жыйынтыгы (30%)
  insert into public.user_progress (user_id, topic_id, completed, progress, test_ok, test_total, updated_at)
  select uid, l.n, l.done,
    least(100, (case when l.done then 40 else 0 end) + 10 * least(3, l.stars) + coalesce(round(30.0 * l.ok / nullif(l.total, 0)), 0))::integer,
    l.ok, l.total, now()
  from (
    select x.n,
      coalesce((p -> 'lessons' ->> x.n::text)::boolean, false) as done,
      coalesce((p -> 'games' ->> ('lesson-' || x.n))::integer, 0) as stars,
      case when (p -> 'tests' -> x.n::text ->> 'total') ~ '^[0-9]{1,3}$' then (p -> 'tests' -> x.n::text ->> 'ok')::integer end as ok,
      case when (p -> 'tests' -> x.n::text ->> 'total') ~ '^[0-9]{1,3}$' then (p -> 'tests' -> x.n::text ->> 'total')::integer end as total
    from generate_series(1, 68) as x(n)
  ) l
  where l.done or l.stars > 0 or l.total is not null
  on conflict (user_id, topic_id) do update set completed = excluded.completed, progress = excluded.progress,
    test_ok = excluded.test_ok, test_total = excluded.test_total, updated_at = now()
  where (user_progress.completed, user_progress.progress, user_progress.test_ok, user_progress.test_total)
    is distinct from (excluded.completed, excluded.progress, excluded.test_ok, excluded.test_total);

  insert into public.achievements (user_id, achievement, earned_at)
  select uid, left(k, 40), coalesce((case when v ~ '^\d{4}-\d\d-\d\dT' then v::timestamptz end), now())
  from jsonb_each_text(case when jsonb_typeof(p -> 'medals') = 'object' then p -> 'medals' else '{}' end) as m(k, v)
  on conflict (user_id, achievement) do nothing;

  insert into public.game_results (user_id, game, score, updated_at)
  select uid, left(k, 40), least(v::integer, 100000), now()
  from jsonb_each_text(case when jsonb_typeof(p -> 'games') = 'object' then p -> 'games' else '{}' end) as g(k, v)
  where v ~ '^[0-9]{1,6}$'
  on conflict (user_id, game) do update set score = excluded.score, updated_at = now() where game_results.score <> excluded.score;

  insert into public.laboratory_results (user_id, lab, tasks_done, updated_at)
  select uid, left(regexp_replace(k, '-\d+$', ''), 40), count(*), now()
  from jsonb_each_text(case when jsonb_typeof(p -> 'tasks') = 'object' then p -> 'tasks' else '{}' end) as t(k, v)
  where k ~ '^(lab|sim)-'
  group by 2
  on conflict (user_id, lab) do update set tasks_done = excluded.tasks_done, updated_at = now() where laboratory_results.tasks_done <> excluded.tasks_done;
  get diagnostics n = row_count;
end $$;

-- Рейтинг: уруксат алган окуучулардын аты жана фамилиясынын биринчи тамгасы гана, email жана id берилбейт.
create or replace function public.leaderboard() returns jsonb
language sql stable security definer set search_path = '' as $$
  with r as (
    select p.id, trim(p.first_name || ' ' || left(p.last_name, 1) || case when p.last_name <> '' then '.' else '' end) as name,
      coalesce(s.xp, 0) as xp
    from public.profiles p left join public.user_state s on s.user_id = p.id
    where p.role = 'student' and p.access_status = 'approved'
  ), ranked as (select *, rank() over (order by xp desc) as place from r)
  select jsonb_build_object(
    'rows', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'xp', xp, 'place', place, 'me', id = auth.uid()) order by place, name)
                      from (select * from ranked order by place, name limit 20) t), '[]'),
    'me', (select place from ranked where id = auth.uid()),
    'total', (select count(*) from r))
  where auth.uid() is not null
$$;

-- AI: бир күндөгү суроолордун саны. Сервер бул функцияларды колдонуучунун өз токени менен чакырат:
-- адегенде ai_used() менен чекти текшерет, жооп ийгиликтүү бүткөндө ai_take() менен эсептейт.
create or replace function public.ai_used() returns integer
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_access() then raise exception 'forbidden' using errcode = '42501'; end if;
  return coalesce((select n from public.ai_usage where user_id = auth.uid() and day = current_date), 0);
end $$;
create or replace function public.ai_take() returns integer
language plpgsql security definer set search_path = '' as $$
declare k integer;
begin
  if not public.has_access() then raise exception 'forbidden' using errcode = '42501'; end if;
  insert into public.ai_usage (user_id, day, n) values (auth.uid(), current_date, 1)
  on conflict (user_id, day) do update set n = ai_usage.n + 1
  returning n into k;
  return k;
end $$;

-- ---------------------------------------------------------------- мугалимдин тапшырмалары
-- Тесттин суроолору: тапшыра электе туура жооптор алынып салынат.
create or replace function public.get_task(task bigint) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  t public.teacher_tasks;
  s public.task_submissions;
begin
  if not public.has_access() then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into t from public.teacher_tasks where id = task;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  select * into s from public.task_submissions where task_id = task and user_id = auth.uid();
  if public.is_staff() or s.id is not null then
    return jsonb_build_object('id', t.id, 'title', t.title, 'description', t.description, 'lesson', t.lesson, 'due', t.due,
      'questions', t.questions, 'answers', s.answers, 'points', s.points, 'comment', s.comment);
  end if;
  return jsonb_build_object('id', t.id, 'title', t.title, 'description', t.description, 'lesson', t.lesson, 'due', t.due,
    'questions', (select jsonb_agg(q - 'answer' order by i) from jsonb_array_elements(t.questions) with ordinality as x(q, i)));
end $$;

create or replace function public.submit_task(task bigint, answers jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  qs jsonb;
  clean jsonb := '[]';
  pts jsonb := '[]';
  q jsonb;
  a jsonb;
  i integer := 0;
begin
  if not public.has_access() or public.my_role() <> 'student' then raise exception 'forbidden' using errcode = '42501'; end if;
  select questions into qs from public.teacher_tasks where id = task;
  if qs is null then raise exception 'not_found' using errcode = 'P0002'; end if;
  if jsonb_typeof(answers) <> 'array' or jsonb_array_length(answers) <> jsonb_array_length(qs) then raise exception 'bad_input' using errcode = '22023'; end if;
  for q in select value from jsonb_array_elements(qs) loop
    a := answers -> i;
    if q ->> 'type' = 'open' then
      a := to_jsonb(left(coalesce(case when jsonb_typeof(a) = 'string' then a #>> '{}' end, ''), 2000));
      pts := pts || case when btrim(a #>> '{}') = '' then '0'::jsonb else 'null'::jsonb end;
    else
      if jsonb_typeof(a) <> 'number' then a := '-1'; end if;
      pts := pts || to_jsonb(case when a = q -> 'answer' then 1 else 0 end);
    end if;
    clean := clean || jsonb_build_array(a);
    i := i + 1;
  end loop;
  insert into public.task_submissions (task_id, user_id, answers, points) values (task, auth.uid(), clean, pts);
  return pts;
exception when unique_violation then
  raise exception 'already_sent' using errcode = '23505';
end $$;

-- Мугалим ачык суроолорду баалайт (өз тапшырмасын, админ бардыгын).
create or replace function public.grade_submission(sub bigint, points jsonb, note text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  s record;
  out jsonb := '[]';
  i integer := 0;
  q jsonb;
begin
  select ts.points as old, t.questions, t.teacher_id into s
  from public.task_submissions ts join public.teacher_tasks t on t.id = ts.task_id where ts.id = sub;
  if not found or not public.is_staff() or (s.teacher_id <> auth.uid() and not public.is_admin()) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if jsonb_typeof(points) <> 'array' or jsonb_array_length(points) <> jsonb_array_length(s.questions) then raise exception 'bad_input' using errcode = '22023'; end if;
  for q in select value from jsonb_array_elements(s.questions) loop
    if q ->> 'type' = 'open' then
      if not (points -> i in ('0'::jsonb, '1'::jsonb, 'null'::jsonb)) then raise exception 'bad_input' using errcode = '22023'; end if;
      out := out || jsonb_build_array(points -> i);
    else
      out := out || jsonb_build_array(s.old -> i);
    end if;
    i := i + 1;
  end loop;
  update public.task_submissions set points = out, comment = left(coalesce(note, ''), 1000) where id = sub;
end $$;

-- ---------------------------------------------------------------- админ
create or replace function public.admin_set_status(target uuid, status public.access_status) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.user_role;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if target = auth.uid() then raise exception 'self' using errcode = '42501'; end if;
  select role into r from public.profiles where id = target;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if r = 'admin' then raise exception 'forbidden' using errcode = '42501'; end if;
  perform set_config('fizoyun.admin_op', 'on', true);
  update public.profiles set access_status = status,
    approved_at = case when status = 'approved' then now() else approved_at end,
    approved_by = case when status = 'approved' then auth.uid() else approved_by end
  where id = target;
  perform set_config('fizoyun.admin_op', 'off', true);
  insert into public.admin_logs (admin_id, target_user_id, action) values (auth.uid(), target, 'status:' || status);
end $$;

-- Админ мугалимди дайындайт же кайра окуучу кылат. Админ ролун бул функция бербейт (supabase/admin.sql караңыз).
create or replace function public.admin_set_role(target uuid, new_role public.user_role) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.user_role;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if target = auth.uid() or new_role = 'admin' then raise exception 'forbidden' using errcode = '42501'; end if;
  select role into r from public.profiles where id = target;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if r = 'admin' then raise exception 'forbidden' using errcode = '42501'; end if;
  perform set_config('fizoyun.admin_op', 'on', true);
  update public.profiles set role = new_role,
    access_status = case when new_role = 'teacher' then 'approved' else access_status end,
    approved_at = case when new_role = 'teacher' and access_status <> 'approved' then now() else approved_at end,
    approved_by = case when new_role = 'teacher' and access_status <> 'approved' then auth.uid() else approved_by end
  where id = target;
  perform set_config('fizoyun.admin_op', 'off', true);
  insert into public.admin_logs (admin_id, target_user_id, action) values (auth.uid(), target, 'role:' || new_role);
end $$;

create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return (select jsonb_build_object(
    'total', count(*),
    'pending', count(*) filter (where role = 'student' and access_status = 'pending'),
    'approved', count(*) filter (where role = 'student' and access_status = 'approved'),
    'rejected', count(*) filter (where role = 'student' and access_status = 'rejected'),
    'suspended', count(*) filter (where role = 'student' and access_status = 'suspended'),
    'teachers', count(*) filter (where role = 'teacher'),
    'admins', count(*) filter (where role = 'admin'))
  from public.profiles);
end $$;

-- Функциялар: анонимге жабык, кирген колдонуучуга ачык (ар бири өзү укукту текшерет).
revoke execute on function public.my_role(), public.is_admin(), public.is_staff(), public.has_access(), public.my_access(),
  public.can_see_user(uuid), public.sync_progress(jsonb), public.leaderboard(), public.ai_used(), public.ai_take(), public.get_task(bigint),
  public.submit_task(bigint, jsonb), public.grade_submission(bigint, jsonb, text), public.admin_set_status(uuid, public.access_status),
  public.admin_set_role(uuid, public.user_role), public.admin_stats(), public.handle_new_user(), public.handle_email_change()
  from public, anon;
grant execute on function public.my_role(), public.is_admin(), public.is_staff(), public.has_access(), public.my_access(),
  public.can_see_user(uuid), public.sync_progress(jsonb), public.leaderboard(), public.ai_used(), public.ai_take(), public.get_task(bigint),
  public.submit_task(bigint, jsonb), public.grade_submission(bigint, jsonb, text), public.admin_set_status(uuid, public.access_status),
  public.admin_set_role(uuid, public.user_role), public.admin_stats()
  to authenticated;

-- ---------------------------------------------------------------- файлдар (Supabase Storage)
-- avatars: ачык окулат (профилдин сүрөтү), ар ким өз папкасына гана жазат: <user_id>/...
-- materials: жабык. Мугалим/админ жүктөйт, уруксаты бар колдонуучулар окуйт.
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('materials', 'materials', false) on conflict (id) do nothing;

drop policy if exists "avatars own insert" on storage.objects;
create policy "avatars own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars own update" on storage.objects;
create policy "avatars own update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars own delete" on storage.objects;
create policy "avatars own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars own select" on storage.objects;
create policy "avatars own select" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "materials staff insert" on storage.objects;
create policy "materials staff insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'materials' and public.is_staff() and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "materials read" on storage.objects;
create policy "materials read" on storage.objects for select to authenticated
  using (bucket_id = 'materials' and public.has_access());
drop policy if exists "materials staff delete" on storage.objects;
create policy "materials staff delete" on storage.objects for delete to authenticated
  using (bucket_id = 'materials' and public.is_staff() and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- ---------------------------------------------------------------- Realtime
-- Админ уруксат бергенде же токтотконда окуучунун барагы дароо билет (RLS боюнча өз профилин гана алат).
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles') then
    alter publication supabase_realtime add table public.profiles;
  end if;
end $$;
