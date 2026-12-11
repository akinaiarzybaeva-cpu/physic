-- 002: катталуу админдин уруксаты менен.
--   * Ролдор: user (окуучу), teacher, admin. Мурунку 'student' → 'user'.
--   * Абалдар: pending, approved, rejected, blocked. Мурунку 'suspended' → 'blocked'.
--   * Телефон номери (каттоодо милдеттүү; эски аккаунттарда бош болушу мүмкүн).
--   * telegram_chat_id: колдонуучуга Telegram аркылуу билдирүү үчүн (бот туташканда толтурулат).
alter table users add column if not exists phone text check (phone is null or phone ~ '^\+?[0-9]{9,15}$');
alter table users add column if not exists telegram_chat_id text check (telegram_chat_id is null or telegram_chat_id ~ '^-?[0-9]{1,20}$');

alter table users drop constraint if exists users_role_check;
alter table users drop constraint if exists users_access_status_check;
update users set role = 'user' where role = 'student';
update users set access_status = 'blocked' where access_status = 'suspended';
alter table users alter column role set default 'user';
alter table users add constraint users_role_check check (role in ('user', 'teacher', 'admin'));
alter table users add constraint users_access_status_check check (access_status in ('pending', 'approved', 'rejected', 'blocked'));

update admin_logs set action = 'status:blocked' where action = 'status:suspended';
update admin_logs set action = 'role:user' where action = 'role:student';
