-- Databaza hry pre Supabase (SQL Editor). POZOR: spustenie VYMAZE vsetky casy aj mena a zacne odznova.
-- Casy moze kazdy citat. Zapisuje sa len cez dve funkcie nizsie; menit a mazat z hry nemoze nikto.
drop function if exists public.zaber_meno(text, text);
drop function if exists public.pridaj_cas(text, int, text, numeric, numeric, numeric);
drop function if exists public.najlepsie(int);
drop table if exists public.casy;
drop table if exists public.mena;

-- meno patri jednemu zariadeniu; "Laurinka", "laurínka" a "Lau rinka" sa beru ako to iste meno
create table public.mena (
  kluc text primary key,
  meno text not null check (char_length(meno) between 1 and 14),
  zariadenie text not null unique check (char_length(zariadenie) between 20 and 80),
  kedy timestamptz not null default now()
);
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
alter table public.mena enable row level security;
revoke all on public.casy, public.mena from anon, authenticated;
grant select on public.casy to anon;
create policy "citat" on public.casy for select to anon using (true);

-- vrati meno, ktore zariadeniu patri, alebo null, ked ho uz ma niekto iny
create function public.zaber_meno(p_meno text, p_zar text) returns text
language plpgsql security definer set search_path = '' as $$
declare m text; k text;
begin
  select meno into m from public.mena where zariadenie = p_zar;
  if m is not null then return m; end if;
  m := btrim(regexp_replace(normalize(p_meno), '\s+', ' ', 'g'));
  k := translate(replace(lower(m), ' ', ''), 'áäčďéěëíĺľňóôöőŕřšťúůüűýž', 'aacdeeeillnoooorrstuuuuyz');
  insert into public.mena (kluc, meno, zariadenie) values (k, m, p_zar) on conflict do nothing;
  return (select meno from public.mena where zariadenie = p_zar);
end $$;

-- cas sa zapise pod menom zariadenia; kto meno nema, dostane odpoved 403
create function public.pridaj_cas(p_id text, p_uroven int, p_zar text, p_l1 numeric, p_l2 numeric, p_l3 numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare m text;
begin
  select meno into m from public.mena where zariadenie = p_zar;
  if m is null then raise sqlstate 'PT403' using message = 'zariadenie nema meno'; end if;
  insert into public.casy (id, uroven, meno, l1, l2, l3) values (p_id, p_uroven, m, p_l1, p_l2, p_l3) on conflict do nothing;
end $$;

-- tabulka: kazdy hrac ma len jeden riadok so svojim najlepsim casom (0 = spolu, 1 az 3 = level)
create function public.najlepsie(p_v int) returns table (id text, meno text, l1 numeric, l2 numeric, l3 numeric)
language sql stable set search_path = '' as $$
  select b.id, b.meno, b.l1, b.l2, b.l3 from (
    select distinct on (c.meno) c.*, case p_v when 1 then c.l1 when 2 then c.l2 when 3 then c.l3 else c.spolu end as cas
    from public.casy c where c.uroven = case when p_v in (1, 2) then p_v else 3 end
    order by c.meno, cas, c.kedy
  ) b order by b.cas, b.kedy limit 10
$$;

revoke execute on function public.zaber_meno(text, text), public.pridaj_cas(text, int, text, numeric, numeric, numeric), public.najlepsie(int) from public, authenticated;
grant execute on function public.zaber_meno(text, text), public.pridaj_cas(text, int, text, numeric, numeric, numeric), public.najlepsie(int) to anon;
notify pgrst, 'reload schema';
