-- Админ «Колдонуучулар» бөлүмүнөн төлөмсүз уруксат берсе, төлөм «Төлөм күтүлүүдө» бойдон калбасын:
-- ал тастыкталган деп белгиленет жана waived = true (акча келген эмес, админ өзү уруксат берген).
alter table payments add column if not exists waived boolean not null default false;
-- Мурда ушундай кабыл алынгандар: аккаунту ачык, бирок төлөмү дагы эле «күтүлүүдө»
update payments p set status = 'confirmed', waived = true, reviewed_at = coalesce(p.reviewed_at, u.approved_at, now()), updated_at = now()
  from users u where u.id = p.user_id and u.role = 'user' and u.access_status = 'approved' and p.status = 'awaiting';
