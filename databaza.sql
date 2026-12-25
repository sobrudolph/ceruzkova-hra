-- Tabulka casov pre Supabase (SQL Editor). Kazdy moze casy citat a pridat, nikto ich nemoze menit ani mazat.
-- Za kazdy dokonceny level pribudne jeden riadok; riadok s uroven = 3 ma vsetky tri casy aj sucet.
create table public.casy (
  id text not null check (char_length(id) between 8 and 60),
  uroven smallint not null check (uroven between 1 and 3),
  meno text not null check (char_length(meno) between 1 and 14),
  l1 numeric(9,2) not null check (l1 between 20 and 86400),
  l2 numeric(9,2) check (l2 between 20 and 86400),
  l3 numeric(9,2) check (l3 between 10 and 86400),
  spolu numeric(10,2) generated always as (l1 + l2 + l3) stored,
  kedy timestamptz not null default now(),
  primary key (id, uroven),
  check ((uroven >= 2) = (l2 is not null)),
  check ((uroven = 3) = (l3 is not null))
);
create index on public.casy (uroven, l1);
create index on public.casy (uroven, l2);
create index on public.casy (uroven, l3);
create index on public.casy (uroven, spolu);
alter table public.casy enable row level security;
create policy "citat" on public.casy for select to anon using (true);
create policy "pridat" on public.casy for insert to anon with check (true);
revoke all on public.casy from anon, authenticated;
grant select on public.casy to anon;
grant insert (id, uroven, meno, l1, l2, l3) on public.casy to anon;
