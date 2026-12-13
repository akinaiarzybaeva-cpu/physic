# ФизОюн

7-класстын окуучулары үчүн физика сайты: 68 сабак, оюндар, виртуалдык лабораториялар, тесттер, XP жана жылдыздар.
Интерфейси кыргызча, орусча жана англисче, жарык жана караңгы режими бар. Сабактардын, оюндардын жана тесттердин мазмуну азырынча кыргызча гана.

Долбоор эки бөлүктөн турат:

| Бөлүк | Технология | Дарек (иштеп чыгууда) |
|---|---|---|
| `frontend/` | HTML, CSS, JavaScript, Vite | http://localhost:5173 |
| `backend/` | Node.js, Express, PostgreSQL, JWT, bcrypt | http://localhost:5000/api |

## Уруксаттар кыскача

| Ким | Эмне ачык |
|---|---|
| Конок (аккаунтсуз) | 1-сабак (теориясы, оюну, тажрыйбасы, тести), прогресс ушул браузерде |
| Катталып, админ кабыл ала элек (`pending`), четке кагылган (`rejected`) же бөгөттөлгөн (`blocked`) | Кире албайт: кирүү бетинде себеби айтылат. Конок катары 1-сабак ачык |
| Колдонуучу (`user`), `approved` | 68 сабак, оюндар, лаборатория, симуляторлор, AI, рейтинг, мугалимдин тапшырмалары |
| Мугалим (`teacher`) | Баары + мугалимдин кабинети (окуучулардын прогресси, тапшырмалар, баалоо, материалдар) |
| Администратор (`admin`) | Баары + админ панели («Колдонуучулар»: жаңы өтүнүчтөр, кабыл алынгандар, четке кагылгандар; кабыл алуу, четке кагуу, бөгөттөө, кайра уруксат, мугалим дайындоо, убактылуу пароль, журнал) |

Каттоо: аты-жөнү, email, телефон, пароль. Ар ким катталганда `user` + `pending` болот, токен берилбейт — өтүнүч админге кетет. Админ аккаунтун ачык каттоо аркылуу түзүүгө болбойт. Ролду жана статусту админ гана өзгөртөт. Кирүүдө жана ар бир API суроосунда статус текшерилет: колдонуучу бөгөттөлсө, анын токени дароо иштебей калат (401 `account_blocked`). Бул backend'де текшерилет
(`backend/src/middleware/auth.js`, `backend/src/utils/access.js`): баскычты жашыруу гана эмес. Колдонуучунун ролу JWT'ге
жазылбайт, ар бир суроодо базадан окулат, ошондуктан админ уруксат берсе же алса, ал дароо күчүнө кирет.
2–68-сабактардын жана оюндардын коду `frontend/dist/assets/p/` папкасында: backend аны уруксаты жок адамга бербейт (401 / 403).

### Төлөм (QR + WhatsApp)

1. Тариф бирөө гана: **STANDARD**, демейки баасы 500 сом (админ өзгөртөт). Каттоо бетинде тарифтин карточкасы турат; окуучу форманы толтуруп «Сатып алуу» же «Запрос жөнөтүү» баскычын басат. Ал `pending` болот, кадимки токен берилбейт. Анын ордуна **төлөм токени** берилет (JWT, `scope: 'pay'`, 14 күн). Ал `X-Payment-Token` баш сабы менен `/api/payment/me` маршруттарында гана иштейт: сабактарды, AI'ды ж.б. ачпайт. Уруксат күткөн окуучу кайра кирүүгө аракет кылса (пароль туура болсо), сервер `403 account_pending` менен кошо жаңы төлөм токенин берет.
2. `#payment` бетинде STANDARD карточкасындагы «Сатып алуу» баскычы QR терезесин ачат: QR сүрөтү (чоңойтуп көрүүгө жана сактоого болот), сумма, админдин түшүндүрмөсү. «Төлөдүм» баскычынан кийин «WhatsApp аркылуу чек жөнөтүү» баскычы чыгат. Ал `https://wa.me/<номер>?text=…` шилтемесин даяр билдирүү менен ачат (аты-жөнү, email, тариф, сумма), чекти окуучу өзү тиркейт.
3. Абалдар: `awaiting` (төлөм күтүлүүдө) → `receipt_sent` (чек жөнөтүлдү) → `reviewing` (текшерилүүдө) → `confirmed` (тастыкталды) же `rejected` (четке кагылды, себеби окуучуга көрүнөт). «Чек жөнөтүлдү» сайтты ачпайт.
4. Админ панелиндеги «Төлөмдөр» бөлүмүндө админ «Текшерүүгө алуу», «Төлөмдү тастыктоо», «Төлөмдү четке кагуу» жана «Колдонуучуга уруксат берүү» (төлөмсүз) баскычтарын колдонот. Тастыктаганда аккаунт `approved` болот жана STANDARD тарифи активдешет (бардык сабактар ачылат). Төлөм `ai_plan`'ды өзгөртпөйт: AI Free/Pro — өзүнчө функция, аны админ «AI мугалим» бөлүмүнөн берет. «Колдонуучулар» таблицасында ар бир колдонуучунун тарифи жана төлөмүнүн абалы көрүнөт.
5. «Төлөм жөндөөлөрү» бөлүмүндө админ QR сүрөтүн (PNG/JPEG/WebP, ≤3 МБ, `files` таблицасында) алмаштырат жана WhatsApp номерин, валютаны, STANDARD тарифинин баасын жана түшүндүрмөнү өзгөртөт. `005_standard_tariff.sql` миграциясы эски `pro` төлөмдөрүн `standard` кылат, ачык төлөмдөрдүн суммасын 500 кылат жана базада `tariff = 'standard'` чектөөсүн коёт. Баары базада (`app_settings`, `payments`), коддо эмес.

Онлайн төлөм (банктын API'си) туташкан эмес: төлөмдү админ чек боюнча колу менен текшерет.

## Иштетүү (өз компьютериңде)

Керек: [Node.js](https://nodejs.org) 20.6 же жаңыраак (24 сунушталат) жана PostgreSQL (төмөндө үч жолу бар).

### 1. Маалымат базасы — бирин танда

**А. PostgreSQL орнотулбаса (эң оңой, иштеп чыгуу үчүн гана).** PGlite — PostgreSQL'дин өзү, Node ичинде иштейт:

```bash
cd backend
npm install
npm run db:local        # бул терминал ачык турсун: 127.0.0.1:5432
```

`.env` ичинде: `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/postgres`. Маалымат `backend/.pgdata/` папкасында сакталат.

**Б. Жергиликтүү PostgreSQL.** [postgresql.org/download](https://www.postgresql.org/download/) орнотуп, база түз:

```bash
psql -U postgres -c "CREATE DATABASE fizoyun;"
```

`.env` ичинде: `DATABASE_URL=postgresql://postgres:СЫРСӨЗҮҢ@localhost:5432/fizoyun`

**В. Supabase'тин PostgreSQL'и (онлайн, акысыз).** supabase.com → долбоор → **Connect** → **Session pooler** → URI'ди көчүр,
`[YOUR-PASSWORD]` ордуна базанын сырсөзүн кой (Project Settings → Database'тен алмаштырса болот). Supabase'тин API ачкычтары
(`sb_publishable_…`, `sb_secret_…`) бул долбоорго **керек эмес**: backend базага түз туташат.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env    # Windows: copy .env.example .env
# .env ичинде DATABASE_URL жана JWT_SECRET толтур
npm run dev             # http://localhost:5000/api — таблицалар биринчи иштеткенде өзү түзүлөт
```

JWT_SECRET түзүү: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### 3. Frontend (башка терминалда)

```bash
cd frontend
npm install
cp .env.example .env    # VITE_API_URL=http://localhost:5000/api
npm run dev             # http://localhost:5173
```

### 4. Биринчи администратор

**А. Environment Variables аркылуу (сунушталат).** `backend/.env` же Render → Environment: `ADMIN_EMAIL` жана `ADMIN_PASSWORD`
(кеминде 12 белги, тамга жана сан; `ChangeThisPassword123!` сыяктуу мисал кабыл алынбайт). Сервер ишке киргенде админди **бир жолу**
түзөт: кайра иштетсе дубликат пайда болбойт, админ паролун панелде алмаштырса, ал эскисине кайтпайт. Ал email менен мурда
катталган аккаунт болсо, ал админ болот, бирок паролу `ADMIN_PASSWORD`'го алмашып, эски сессиялары жабылат (дубликат түзүлбөйт). Кирүү: **/admin/login** (сайттын ичинде `#admin/login`) —
бул бет админ эмес адамга токен бербейт (`not_admin`).

**Б. Сайтта катталып, анан:**

```bash
cd backend
npm run make-admin -- сенин@email.kg
```

Кайра кир — «Кабинет» бетинде «Администратордун панели» пайда болот. Админ ролун API аркылуу берүүгө болбойт:
бул буйрук базага (DATABASE_URL) кире алган адам үчүн гана.

### Бир дарек менен (production'догудай)

```bash
cd frontend && npm run build     # frontend/dist
cd ../backend && npm start       # http://localhost:5000 — сайт да, API да ушул жерде
```

Backend `frontend/dist` бар болсо, сайтты өзү берет жана жабык сабактардын файлдарын коргойт. `npm run dev` режиминде
(5173) файлдар корголбойт — бул иштеп чыгуу үчүн гана.

## Жөндөөлөр (ENV)

**`backend/.env`** (`backend/.env.example` карагыла):

| Өзгөрмө | Милдеттүүбү | Эмне |
|---|---|---|
| `DATABASE_URL` | ооба | PostgreSQL дареги |
| `JWT_SECRET` | production'до ооба | кеминде 32 белгиден турган кокус сап; жок болсо production'до сервер иштебейт |
| `PORT` | жок | демейки 5000 |
| `CLIENT_URL` | жок | frontend'дин дареги (CORS), демейки `http://localhost:5173`; бир нечеси үтүр менен |
| `JWT_EXPIRES_IN` | жок | демейки `7d` («Мени эстеп кал» белгиленбесе — 12 саат) |
| `NODE_ENV` | хостингде | `production` — коопсуз cookie, JWT_SECRET текшерүү |
| `DATABASE_SSL` | жок | алыскы база үчүн SSL өзү күйөт; `true` / `false` менен өзгөрт |
| `GEMINI_API_KEY` | жок | AI мугалим үчүн ([aistudio.google.com](https://aistudio.google.com) → Get API key). Серверде гана колдонулат, frontend'ге чыкпайт. Жок болсо AI «туташкан эмес» деп ачык айтат |
| `GEMINI_MODEL` | жок | демейки `gemini-3.5-flash-lite` |
| `ANTHROPIC_API_KEY` | жок | запас: `GEMINI_API_KEY` жок болсо Claude колдонулат |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | жок | биринчи админ (жогоруда «Биринчи администратор»). Чыныгы паролду GitHub'га жазба |
| `AI_DAILY_LIMIT`, `AI_PRO_DAILY_LIMIT` | жок | Free / Pro тарифте бир окуучуга күнүнө AI суроолор, демейки 30 / 150 (админ панелинен да өзгөрөт) |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_ADMIN_CHAT_ID` | жок | Telegram билдирүүлөрү: жаңы өтүнүч админге келет. Бот: @BotFather → /newbot. Chat id: ботко жазып, `https://api.telegram.org/bot<TOKEN>/getUpdates` ачып, `message.chat.id` ал. Колдонуучуга жыйынтык `users.telegram_chat_id` толтурулса гана жөнөтүлөт. Жок болсо билдирүү жөнөтүлбөйт, калганы иштей берет |
| `FRONTEND_DIST`, `RUN_MIGRATIONS`, `TRUST_PROXY`, `BCRYPT_ROUNDS` | жок | өзгөчө учурлар үчүн (`backend/src/config/env.js`) |

**`frontend/.env`**: `VITE_API_URL` — API дареги. Бош калса, ошол эле домендеги `/api` колдонулат (backend сайтты өзү бергенде ушундай).

`.env` файлдары GitHub'га жүктөлбөйт (`.gitignore`). Купуя маанилерди кодго жазба.

## API

Бардык жооптор JSON. Ката: `{ "error": "код" }` (мис. `need_login`, `need_approval`, `forbidden`, `bad_input`) —
окуучуга көрүнүүчү тексти `frontend/src/core/api.js` ичинде. Кирген колдонуучу: `Authorization: Bearer <token>`.

| Метод жана жол | Ким | Эмне |
|---|---|---|
| `POST /api/auth/register` | баары | `{ first_name, last_name, email, phone, password }` → 201 `{ status: "pending", user }`, токен жок (дайыма user/pending) |
| `POST /api/auth/login` | баары | кирүү → `{ token, user }`; кабыл алына элек / четке кагылган / бөгөттөлгөн болсо 403 `account_pending` / `account_rejected` / `account_blocked` |
| `POST /api/auth/admin-login` | баары | админдин кирүүсү; админ эмес болсо 403 `not_admin`, токен жок |
| `POST /api/auth/logout` | баары | чыгуу (cookie өчөт) |
| `GET /api/auth/me` | кирген | өзүм жөнүндө |
| `PATCH /api/auth/password` | кирген | паролду алмаштыруу (учурдагы пароль менен); эски сессиялар жабылат |
| `GET /api/topics` | баары | окуу планынын 7 бөлүмү |
| `GET /api/lessons?topic=` | баары | 68 сабак, ар биринде `locked` (ушул колдонуучу үчүн) |
| `GET /api/lessons/:id` | уруксаты боюнча | бир сабак (жабык болсо 401 / 403) |
| `GET /api/progress`, `POST /api/progress` | кирген | толук прогресс (XP, жылдыздар, тесттер, медалдар) — алуу / сактоо |
| `GET /api/progress/results` | кирген | жыйынтыктар: сабактар, тесттердин тарыхы, оюндар, лабораториялар, медалдар |
| `POST /api/quizzes/submit` | кирген | `{ lesson, correct, total }` — сервер пайызды эсептеп, тарыхка жазат |
| `POST /api/games/submit` | кирген | `{ game, score }` — эң жакшы жыйынтык сакталат |
| `GET /api/users/profile`, `PATCH /api/users/profile` | кирген | профиль |
| `POST /api/users/avatar` | кирген | профилдин сүрөтү (PNG/JPG/WEBP/GIF, 2 МБ) |
| `GET /api/users/:id/results` | өзү, мугалим, админ | окуучунун жыйынтыгы |
| `GET /api/leaderboard` | кирген | рейтинг (аты жана фамилиясынын тамгасы гана) |
| `GET /api/tasks`, `GET /api/tasks/:id`, `POST /api/tasks/:id/submit` | уруксаты бар | мугалимдин тапшырмалары |
| `GET /api/materials`, `GET /api/materials/:id/file` | уруксаты бар | окуу материалдары |
| `GET /api/teacher/students` | мугалим, админ | окуучулар жана алардын прогресси |
| `POST /api/tasks`, `DELETE /api/tasks/:id`, `GET /api/tasks/:id/submissions`, `PATCH /api/submissions/:id` | мугалим, админ | тапшырма түзүү, өчүрүү, жоопторду баалоо |
| `POST /api/materials`, `DELETE /api/materials/:id` | мугалим, админ | материал жүктөө (20 МБ), өчүрүү |
| `GET /api/admin/stats`, `/users`, `/logs` | админ | статистика, колдонуучулар, журнал |
| `PATCH /api/admin/users/:id/access` | админ | `{ status: approved \| pending \| rejected \| blocked }` |
| `PATCH /api/admin/users/:id/role` | админ | `{ role: teacher \| user }` |
| `POST /api/admin/users/:id/reset-password` | админ | убактылуу пароль (окуучу паролун унутса) |
| `GET /api/ai`, `POST /api/ai` | уруксаты бар | AI жардамчы (жооп NDJSON агымы менен) |
| `GET /api/health` | баары | сервер жана база иштеп жатабы |

## Маалымат базасы

Таблицалар `backend/src/models/migrations/001_init.sql` ичинде, `002_status_phone.sql` телефон жана Telegram талааларын кошот, эски `student` → `user`, `suspended` → `blocked` кылат. Backend ишке киргенде (же `npm run migrate`) жаңы
миграциялар бир жолу иштейт жана 7 бөлүм менен 68 сабак `backend/src/data/curriculum.json`'дон жүктөлөт.

| Таблица | Эмне |
|---|---|
| `users` | колдонуучулар: email, пароль (bcrypt хеш), аты, ролу, уруксаттын абалы, ким качан уруксат берди |
| `topics`, `lessons` | окуу планы: 7 бөлүм, 68 сабак, кайсынысы баарына ачык |
| `progress` | ар бир сабак: өтүлдүбү, жылдыздар, тесттин эң жакшы жыйынтыгы, жалпы пайыз |
| `progress_state` | браузердеги толук прогресс (XP, күндөр катары), башка түзмөктө калыбына келтирүү үчүн |
| `quiz_results` | тесттин ар бир аракети (сервер эсептеген пайыз менен) |
| `game_results`, `lab_results` | оюндардын эң жакшы жыйынтыгы, лабораториялык тапшырмалар |
| `achievements` | медалдар |
| `teacher_tasks`, `task_submissions`, `teacher_materials`, `files` | мугалимдин тапшырмалары, жооптор, материалдар, файлдар |
| `admin_logs`, `ai_usage` | админдин аракеттеринин журналы, AI суроолорунун эсеби |

Файлдар (профилдин сүрөтү, материалдар) базада сакталат, ошондуктан хостингдин диски тазаланса да жоголбойт.

**Эски прогресс.** Аккаунтсуз топтолгон прогресс (localStorage, `fizoyun` ачкычы) биринчи киргенде сервердегиси
менен бириктирилип, базага жөнөтүлөт: XP, жылдыздар, тесттер жана медалдар жоголбойт.

## Тесттер

```bash
cd backend && npm test    # 19 API тести: чыныгы PostgreSQL протоколу (PGlite) + pg драйвери + Express
cd frontend && npm test   # котормолор толукпу (ky / ru / en)
cd frontend && npm run build
```

## Render'ге жайгаштыруу

Сайт жана API бир Web Service болуп иштейт (бир дарек, CORS керек эмес, жабык сабактар корголот).

1. Маалымат базасын даярда: Supabase (жогоруда, «В»), же Render → **New → Postgres** (акысыз планы 30 күндөн кийин өчөт).
2. Render → **New → Blueprint** → ушул репозиторий. `render.yaml` баарын жөндөйт: build, start, `/api/health` текшерүүсү.
   Render `DATABASE_URL` маанисин сурайт — базанын дарегин чапта. `JWT_SECRET` өзү түзүлөт.
   (Кол менен түзсөң: Build Command `cd frontend && npm ci --include=dev && npm run build && cd ../backend && npm ci --omit=dev`,
   Start Command `cd backend && npm start`, Environment: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`.)
3. AI керек болсо, Environment'ке `ANTHROPIC_API_KEY` кош.
4. Деплойдон кийин сайтта катталып, өз компьютериңден ошол эле `DATABASE_URL` менен: `cd backend && npm run make-admin -- email`.

**Render'де мурунтан бар Web Service** (Build `npm install && npm run build`, Start `npm run server` же `npm start`) жөндөөлөрүн
өзгөртпөй эле иштейт: түпкү `package.json` frontend'ди жана backend'ди өзү курат. Environment бөлүмүнө `DATABASE_URL` жана
`JWT_SECRET` гана кошуу керек (Render'де `NODE_ENV` коюлбаса да, production эрежелери күйөт). Эски `SUPABASE_URL` жана
`SUPABASE_ANON_KEY` эми керек эмес — өчүрсөң болот.

### Мугалим үчүн

1. Админ сени «Мугалим кылуу» баскычы менен мугалим кылат.
2. «Мугалимдин кабинети»: окуучулардын тизмеси, ар биринин сабактары, тесттери, оюндары жана лабораториялары.
3. Тапшырма же тест түз: тандоо суроолорун сервер өзү баалайт, окуучуга туура жооптор тапшыргыча көрүнбөйт. Ачык жоопторду өзүң баалайсың.
4. Материал (PDF, сүрөт ж.б., 20 МБ чейин) жүктө: уруксаты бар окуучулар гана көрөт.
5. Окуучу паролун унутса, админ панелинде «Убактылуу пароль» баскычы бар.

XP менен сабак прогрессин окуучунун браузери эсептейт, ошондуктан алар мотивация үчүн. Баа коюуга мугалимдин тесттерин колдон: аларды сервер текшерет.

## Түзүлүшү

```
frontend/
  index.html, public/      – беттин каркасы, теманы эрте коюучу скрипт
  vite.config.js           – 5173-порт, /api → 5000 проксиси, жабык мазмунду dist/assets/p/ га бөлүү
  .env.example             – VITE_API_URL
  src/
    main.js, boot.js       – маршрутизатор (бардык даректер файлдын башында), тема жана тил которгуч
    services/              – backend менен байланыш (REST API): http.js (токен, каталар), authService, progressService,
                             lessonService, userService, teacherService, adminService, aiService
    hooks/useUser.js       – кирүү/чыгууга жазылуу
    core/account.js        – сессия, профиль, прогрессти серверге жөнөтүү жана эски прогрессти бириктирүү
    core/access.js         – уруксаттын эрежелери (браузерде баскычтарды жашыруу үчүн)
    core/api.js            – каталардын тексттери
    core/progress.js       – XP, жылдыздар, өтүлгөн сабактар (localStorage)
    core/…                 – оюн, лаборатория, тест, каталог, иконкалар, котормо (ар биринин башында түшүндүрмө)
    pages/                 – беттер: home, lesson, hub, game, me, ai, auth, account, teacher, admin, locked
    data/                  – 68 сабак жана 7 бөлүм, темалар, лабораториялар, оюндар
    lessons/, topics/, labs/, sims/, games/ – окуу мазмуну, оюндар жана тажрыйбалар
    i18n/dict.js           – орусча жана англисче котормолор
    styles/                – CSS
  tests/i18n.test.js       – котормолор толукпу
backend/
  .env.example
  src/
    server.js              – иштетүү: жөндөөлөр, база, миграциялар, сервер
    app.js                 – Express: helmet, CORS, rate limit, маршруттар, frontend/dist
    config/                – env.js (жөндөөлөр), db.js (PostgreSQL pool, транзакциялар)
    routes/                – маршруттар: auth, lessons, progress, users, teacher, admin, ai
    controllers/           – ар бир маршруттун иши
    models/                – userModel.js, migrate.js, migrations/001_init.sql
    middleware/            – auth.js (JWT, ролдор), validate.js (zod), error.js, static.js (жабык файлдар)
    services/              – progressService (прогресс, упай), fileService (жүктөө), aiService (Claude API)
    utils/                 – access.js (уруксат эрежелери), jwt.js, password.js (bcrypt), schemas.js, httpError.js
    data/curriculum.json   – 7 бөлүм жана 68 сабак (frontend/src/data/lessons.js менен бирдей; тест текшерет)
    scripts/               – migrate.js, make-admin.js, local-db.js
  tests/                   – api.test.js, helpers.js
package.json               – хостинг үчүн гана: `npm run build` экөөнү тең курат, `npm start` backend'ди иштетет
render.yaml                – Render Blueprint
old/index.html             – баштапкы прототип (салыштыруу үчүн гана)
```

## Тема бети — бардык темаларда бирдей

| Бөлүм | Файл | Эмне болот |
|---|---|---|
| 1. Түшүнүк | `index.js` → `CONFIG.concept` | аныктамалар, формула карточкасы, турмуштан мисал |
| 2. Оюн | `game.js` | бир нече раунд; ар бир туура раунд **+10 XP**; акырында **1–3 жылдыз** |
| 3. Тажрыйба | `lab.js` | слайдерлер + натыйжа + график |
| 4. Текшерүү | `quiz.js` | **5 суроо**, ар биринен кийин түшүндүрмө; ар бир туура жооп **+10 XP** (биринчи жолу гана) |

**Сабактын оюнун өзгөртүү:** `frontend/src/lessons/ky/play/<сабак>.js` файлы `game` жана `lab` экспорттойт. Түзүлүшү `core/play.js` жана `core/model.js` башында жазылган. Сабактын бети файлды өзү табат. Киришүү үчүн сабактын мазмунуна `intro: { text: [], art }` кош. Бул оюндарда XP жаңы жылдыз үчүн гана берилет (бир жылдыз — 10 XP).

Жылдыздар оюндагы каталарга жараша: 0 ката → ★★★, 1–2 ката → ★★☆, көбүрөөк → ★☆☆. Оюн бүткөндө кошумча жылдыз × 10 XP берилет. Бул эрежелер `frontend/src/core/topic.js` ичинде, бардык темалар үчүн бир жерде.

## Жаңы тема кошуу

Мисал катары «Заттын тыгыздыгы» темасын алалы, slug'ы `tygyzdyk`.

1. **Шаблонду көчүр:** `frontend/src/topics/_template/` папкасын `frontend/src/topics/tygyzdyk/` деп көчүр.
   Папканын аты `data/topics.js` ичиндеги `slug` менен так дал келиши керек.
2. **`index.js`:** `SLUG`, `n`, `title`, `gameName` жана `concept` бөлүгүн толтур (аныктамалар, формула, бирдиктер, мисал).
3. **`game.js`:** оюнду жаз. Шаблондогу жөнөкөй тандоо раунддарын темага ылайык механикага алмаштыр (сүйрөп таштоо, слайдер, эсептөө…). Аягында `finishGame()` чакыр.
4. **`lab.js`:** слайдерлерди, формуланы жана `plot()` графигин ылайыкта.
5. **`quiz.js`:** так 5 суроо жаз, ар биринде `explain` болсун.
6. **`frontend/src/data/topics.js`:** теманын `status` маанисин `'soon'` дан `'ready'` га өзгөрт. Андан кийин `frontend/src/data/lessons.js` ичинде тиешелүү сабакка `topic: '<slug>'` кош — ошондо тема сабактын бетинен ачылат. Тема сабактын бир бөлүгүн гана камтыса, `part: true` да кош.
7. **Текшер:** `cd frontend && npm run dev` иштетип, `http://localhost:5173/#topic/tygyzdyk` дарегин ач.
   Ичинде `TODO` калбаганын текшер: `grep -rn TODO frontend/src/topics/tygyzdyk`.

`main.js` файлына эч нерсе кошпойсуң: `topics/*/index.js` файлдары өзү табылат (`_` менен башталган папкалардан башкасы).

### Текшерүү тизмеси

- [ ] Формулалар, бирдиктер жана сандар 7-класстын китебине дал келет.
- [ ] Тил жөнөкөй, 13 жашар окуучу түшүнөт; ң, ө, ү туура жазылган (латын тамгалары аралашкан эмес).
- [ ] Беттеги бардык `id` теманын slug'ы менен башталат (`tygyzdyk-…`), анткени бир нече теманын бети бир убакта ачык турушу мүмкүн.
- [ ] Оюнду теманы түшүнбөй туруп утуу мүмкүн эмес.
- [ ] Баскычтар ≥ 44px, баары клавиатура (Tab/Enter) менен да иштейт, фокус көрүнүп турат.
- [ ] Сүйрөп таштоо болсо, сенсордук экранда да иштейт (pointer events) жана басып тандоо жолу да бар.
- [ ] Анимация `prefers-reduced-motion` маанисин сыйлайт.
- [ ] 360px туурада горизонталдык скролл жок, караңгы режимде баары окулат.
