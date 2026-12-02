-- Saldo del conto: ogni riga è un'istantanea con data. Vale l'ultima.
create table balances (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  amount numeric(12,2) not null,
  balance_date date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);
alter table balances enable row level security;
create policy "balances_owner" on balances for all using (owner = auth.uid()) with check (owner = auth.uid());
