-- Төлөм: катталган окуучу QR аркылуу төлөйт, чекти WhatsApp'ка жөнөтөт, админ текшерип тастыктайт.
-- Бир колдонуучуга бир төлөм жазуусу (катталуудагы тариф). Төлөмдүн жөндөөлөрү app_settings ('payment') ичинде.

-- QR коддун сүрөтү да files таблицасында сакталат (Render'дин дискине эмес — ал кайра жүктөлгөндө өчөт)
alter table files drop constraint if exists files_kind_check;
alter table files add constraint files_kind_check check (kind in ('avatar', 'material', 'payment_qr'));

create table if not exists payments (
  user_id uuid primary key references users (id) on delete cascade,
  tariff text not null default 'standard' check (tariff in ('standard', 'pro')),
  amount integer not null default 0 check (amount >= 0),
  status text not null default 'awaiting' check (status in ('awaiting', 'receipt_sent', 'reviewing', 'confirmed', 'rejected')),
  reason text not null default '',
  receipt_sent_at timestamptz,
  reviewed_by uuid references users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payments_status_idx on payments (status, updated_at desc);
