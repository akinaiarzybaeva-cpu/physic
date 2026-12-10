-- ФизОюн: PostgreSQL схемасы. npm run migrate (же сервер ишке киргенде) бир жолу иштетет.
-- Укуктар маалымат базасында эмес, backend'де текшерилет (src/middleware/auth.js, src/utils/access.js):
-- база браузерге ачык эмес, ага backend гана DATABASE_URL аркылуу туташат.

-- ---------------------------------------------------------------- колдонуучулар
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and char_length(email) between 3 and 254),
  password_hash text not null,                 -- bcrypt; ачык пароль эч жерде сакталбайт
  first_name text not null check (char_length(first_name) between 1 and 60),
  last_name text not null check (char_length(last_name) between 1 and 60),
  role text not null default 'student' check (role in ('student', 'teacher', 'admin')),
  access_status text not null default 'pending' check (access_status in ('pending', 'approved', 'rejected', 'suspended')),
  token_version integer not null default 0,    -- көбөйсө, мурунку бардык JWT жараксыз болот (пароль алмашканда)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by uuid references users (id) on delete set null,
  last_login_at timestamptz
);
create index if not exists users_role_status on users (role, access_status);

-- Файлдар (профилдин сүрөттөрү, мугалимдин материалдары) базада сакталат: хостингдин диски тазаланса да жоголбойт.
create table if not exists files (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references users (id) on delete cascade,
  kind text not null check (kind in ('avatar', 'material')),
  name text not null check (char_length(name) <= 200),
  mime text not null check (char_length(mime) <= 100),
  size integer not null check (size >= 0),
  data bytea not null,
  created_at timestamptz not null default now()
);
alter table users add column if not exists avatar_file uuid references files (id) on delete set null;

-- ---------------------------------------------------------------- окуу планы
-- topics — окуу планынын бөлүмдөрү, lessons — 68 сабак. Маалыматы src/data/curriculum.json'дон (migrate.js жаңылайт).
create table if not exists topics (
  id integer primary key,
  slug text not null unique,
  title text not null,
  position integer not null,
  lesson_from integer not null,
  lesson_to integer not null
);
create table if not exists lessons (
  id integer primary key check (id between 1 and 68),
  topic_id integer not null references topics (id),
  title text not null,
  note text not null default '',
  short text not null default '',
  interactive text,                            -- даяр интерактивдүү теманын slug'ы (frontend/src/topics)
  is_public boolean not null default false     -- конок жана уруксат күткөн окуучу да ача алат
);
create index if not exists lessons_topic on lessons (topic_id);

-- ---------------------------------------------------------------- прогресс
-- Браузердеги толук прогресс (XP, жылдыздар, күндөр катары). Сайт аны кирген колдонуучу үчүн ушул жерден калыбына келтирет.
create table if not exists progress_state (
  user_id uuid primary key references users (id) on delete cascade,
  data jsonb not null default '{}',
  xp integer not null default 0 check (xp >= 0),
  updated_at timestamptz not null default now()
);

-- Ар бир сабак боюнча: өтүлдүбү, оюндун жылдыздары, тесттин эң жакшы жыйынтыгы жана жалпы пайыз.
create table if not exists progress (
  user_id uuid not null references users (id) on delete cascade,
  lesson_id integer not null references lessons (id),
  completed boolean not null default false,
  stars integer not null default 0 check (stars between 0 and 3),
  best_ok integer,
  best_total integer,
  percent integer not null default 0 check (percent between 0 and 100),
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- Тесттин ар бир аракети (тарых). Эң жакшысы progress таблицасында.
create table if not exists quiz_results (
  id bigint generated always as identity primary key,
  user_id uuid not null references users (id) on delete cascade,
  lesson_id integer not null references lessons (id),
  correct integer not null check (correct >= 0),
  total integer not null check (total between 1 and 100 and correct <= total),
  score integer not null check (score between 0 and 100),   -- пайыз, сервер эсептейт
  created_at timestamptz not null default now()
);
create index if not exists quiz_results_user on quiz_results (user_id, lesson_id);

-- Оюндардын эң жакшы жыйынтыгы: 'lesson-12' (сабактын оюну, жылдыздар) же жалпы оюндун id'си (туура жооптор).
create table if not exists game_results (
  user_id uuid not null references users (id) on delete cascade,
  game text not null check (game ~ '^[a-z0-9-]{1,40}$'),
  score integer not null check (score between 0 and 100000),
  plays integer not null default 1,
  updated_at timestamptz not null default now(),
  primary key (user_id, game)
);

-- Лабораториялар жана симуляторлор: аткарылган тапшырмалардын саны.
create table if not exists lab_results (
  user_id uuid not null references users (id) on delete cascade,
  lab text not null check (char_length(lab) <= 40),
  tasks_done integer not null check (tasks_done >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, lab)
);

create table if not exists achievements (
  user_id uuid not null references users (id) on delete cascade,
  code text not null check (char_length(code) <= 40),
  earned_at timestamptz not null default now(),
  primary key (user_id, code)
);

-- ---------------------------------------------------------------- мугалим жана админ
create table if not exists admin_logs (
  id bigint generated always as identity primary key,
  admin_id uuid references users (id) on delete set null,
  target_user_id uuid references users (id) on delete set null,
  action text not null,
  created_at timestamptz not null default now()
);

-- Мугалимдин тапшырмасы: сабак (lesson) же өз тести (questions). Туура жооптор окуучуга тапшыргандан кийин гана көрүнөт.
create table if not exists teacher_tasks (
  id bigint generated always as identity primary key,
  teacher_id uuid not null references users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  lesson integer references lessons (id),
  questions jsonb check (questions is null or (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) between 1 and 40)),
  due date,
  created_at timestamptz not null default now()
);

create table if not exists task_submissions (
  id bigint generated always as identity primary key,
  task_id bigint not null references teacher_tasks (id) on delete cascade,
  user_id uuid not null references users (id) on delete cascade,
  answers jsonb not null,
  points jsonb not null,                       -- ар бир суроого 1, 0 же null (ачык суроо, мугалим текшерет)
  comment text not null default '' check (char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  unique (task_id, user_id)
);

create table if not exists teacher_materials (
  id bigint generated always as identity primary key,
  teacher_id uuid not null references users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  lesson integer references lessons (id),
  file_id uuid references files (id) on delete set null,
  created_at timestamptz not null default now()
);

-- AI жардамчы: бир күндөгү суроолордун саны.
create table if not exists ai_usage (
  user_id uuid not null references users (id) on delete cascade,
  day date not null,
  n integer not null default 0,
  primary key (user_id, day)
);
