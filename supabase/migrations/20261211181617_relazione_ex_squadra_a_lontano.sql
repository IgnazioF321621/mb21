-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 256 (Ignazio 11/12/2026: «"ex squadra" lo posso confondere con le attività sportive, quindi togliamo questa voce»; poi «si contatto
-- lontano»): la voce «Ex squadra» della Relazione (nota 255) esce dalla scheda; chi l'aveva passa a «Contatto lontano».
-- MODIFICA DI DATI VERI, approvata da Ignazio (via Regia, 11/12/2026). Al momento della scrittura: 1 contatto con relazione = 'ex_squadra'.
-- 1) copia delle righe toccate (id e quello_che_so com'era) nella tabella nuova `copia_256_relazione`, chiusa: RLS senza regole, nessun permesso
--    ad anon e authenticated (la legge solo il proprietario del database);
-- 2) cambia solo la chiave `relazione` di quel campo, il resto di quello_che_so resta identico.
-- Si applica PRIMA di pubblicare l'app. Per tornare indietro:
--   update public.contatti c set quello_che_so = k.quello_che_so from public.copia_256_relazione k where k.id = c.id;
-- ═══════════════════════════════════════════════════════════
create table if not exists public.copia_256_relazione (
  id uuid primary key,
  quello_che_so jsonb,
  copiato_il timestamptz not null default now()
);
alter table public.copia_256_relazione enable row level security;
revoke all on public.copia_256_relazione from anon, authenticated;
grant select, insert, update, delete on public.copia_256_relazione to service_role;
comment on table public.copia_256_relazione is 'Nota Pagine 256: copia di quello_che_so dei contatti con relazione ex_squadra, prima del passaggio a lontano';

insert into public.copia_256_relazione (id, quello_che_so)
select id, quello_che_so from public.contatti where quello_che_so->>'relazione' = 'ex_squadra'
on conflict (id) do nothing;

update public.contatti
   set quello_che_so = jsonb_set(quello_che_so, '{relazione}', '"lontano"')
 where quello_che_so->>'relazione' = 'ex_squadra';

do $$ begin
  if exists (select 1 from public.contatti where quello_che_so->>'relazione' = 'ex_squadra') then
    raise exception 'Nota 256: restano contatti con relazione ex_squadra';
  end if;
end $$;
