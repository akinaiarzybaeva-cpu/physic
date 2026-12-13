-- Тарифтер жөнөкөйлөдү: бир гана STANDARD тариф, баасы 500 сом. Pro тариф (төлөм) алынды.
-- AI мугалимдин Free/Pro планы (users.ai_plan) өзүнчө — ага тийбейбиз: мурда Pro алгандар Pro бойдон калат.
update payments set tariff = 'standard' where tariff <> 'standard';
-- Төлөнө элек төлөмдөр жаңы баага өтөт; «чек жөнөтүлдү» жана андан кийинкилер мурдагы суммасын сактайт
update payments set amount = 500, updated_at = now() where status in ('awaiting', 'rejected');
alter table payments drop constraint if exists payments_tariff_check;
alter table payments add constraint payments_tariff_check check (tariff = 'standard');
-- Сакталган жөндөөлөрдөн Pro тарифин алып, STANDARD баасын 500 кылабыз
update app_settings set value = jsonb_set(value - 'tariffs', '{tariffs}', '{"standard": {"price": 500}}'::jsonb), updated_at = now() where key = 'payment';
