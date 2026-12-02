-- Gestionale personale: schema iniziale. Ogni riga appartiene a un utente (owner) e vale RLS.
create extension if not exists "pgcrypto";

create table clients (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  default_rate numeric(10,2),
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table retainers (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  monthly numeric(10,2) not null,
  start_date date not null,
  end_date date,
  description text not null default ''
);

create table income_items (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  retainer_id uuid references retainers(id) on delete set null,
  kind text not null check (kind in ('ore','progetto','canone')),
  description text not null default '',
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  hours numeric(8,2),
  rate numeric(10,2),
  amount numeric(10,2) not null,
  status text not null default 'da_fatturare' check (status in ('da_fatturare','fatturato','incassato')),
  invoice_date date,
  paid_date date,
  due_date date,
  created_at timestamptz not null default now()
);

create table time_entries (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  entry_date date not null default current_date,
  hours numeric(6,2) not null check (hours > 0),
  note text
);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  description text not null,
  amount numeric(10,2) not null,
  label text not null check (label in ('azienda','personale')),
  category text not null default '',
  recurrence text not null check (recurrence in ('mensile','annuale','una_tantum')),
  start_date date not null,
  end_date date
);

create table expense_payments (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  expense_id uuid not null references expenses(id) on delete cascade,
  occurrence_date date not null,
  paid boolean not null default true,
  unique (expense_id, occurrence_date)
);

alter table clients enable row level security;
alter table retainers enable row level security;
alter table income_items enable row level security;
alter table time_entries enable row level security;
alter table expenses enable row level security;
alter table expense_payments enable row level security;

do $$
declare t text;
begin
  foreach t in array array['clients','retainers','income_items','time_entries','expenses','expense_payments'] loop
    execute format('create policy "%1$s_owner" on %1$s for all using (owner = auth.uid()) with check (owner = auth.uid())', t);
  end loop;
end $$;
