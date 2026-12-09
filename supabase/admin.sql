-- Биринчи администраторду дайындоо. Supabase → SQL Editor ичинде иштет.
-- Адегенде ошол адам сайтта катталып, email'ин ырастасын. Анан төмөнкү email'ди алмаштыр.
-- SQL Editor postgres ролу менен иштейт, ошондуктан бул өзгөртүү RLS'ке жана сайттын функцияларына көз каранды эмес.
-- Сайттын өзүнөн эч ким админ боло албайт: admin_set_role() админ ролун бербейт.

update public.profiles
set role = 'admin', access_status = 'approved', approved_at = now()
where email = lower('admin@example.com');

-- Текшерүү:
select id, email, role, access_status from public.profiles where role = 'admin';
