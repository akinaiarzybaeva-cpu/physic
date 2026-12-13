-- AI мугалим: тариф (free/pro), админдин жөндөөлөрү жана колдонуу статистикасы.

-- Колдонуучунун AI тарифи. Мугалим жана админ дайыма Pro катары эсептелет (коддо).
alter table users add column if not exists ai_plan text not null default 'free';
alter table users drop constraint if exists users_ai_plan_check;
alter table users add constraint users_ai_plan_check check (ai_plan in ('free', 'pro'));

-- Сайттын жөндөөлөрү (ачкыч → JSON). 'ai': { enabled, freeModes, freeLimit, proLimit }
create table if not exists app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references users (id) on delete set null
);

-- Ар бир AI суроосу (статистика үчүн). Суроонун тексти сакталбайт — окуучунун купуялыгы.
create table if not exists ai_events (
  id bigserial primary key,
  user_id uuid not null references users (id) on delete cascade,
  mode text not null check (mode in ('chat', 'solver', 'quiz', 'experiment')),
  ok boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists ai_events_created_idx on ai_events (created_at);
create index if not exists ai_events_user_idx on ai_events (user_id, created_at);
