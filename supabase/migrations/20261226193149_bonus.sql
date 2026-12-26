-- ═══════════════════════════════════════════════════════════
-- Pagina «Bonus» (Ignazio 26/12/2026): i bonus Amway mese per mese, letti dall'EBS (il riepilogo mensile in PDF).
-- SOLO AGGIUNTE: due tabelle nuove. Nessuna tabella, regola, funzione o trigger che c'è già cambia.
--   bonus_mese       una riga per persona e mese, solo importi: il PDF e i nomi del gruppo che contiene non arrivano mai qui.
--   bonus_obiettivi  l'obiettivo di premio netto dell'anno.
-- Ognuno i suoi, l'Admin tutti (come `spazi`). PRIMA questa migrazione, POI l'app.
-- Per tornare indietro: drop table public.bonus_mese; drop table public.bonus_obiettivi;
-- ═══════════════════════════════════════════════════════════

create table public.bonus_mese (
  user_id       uuid not null references public.utenti(id) on delete cascade,
  mese          date not null check (extract(day from mese) = 1),
  premio        numeric(10,2) not null default 0,
  rsc           numeric(10,2) not null default 0,
  bronze        numeric(10,2) not null default 0,
  csi           numeric(10,2) not null default 0,
  altri         numeric(10,2) not null default 0,   -- bonus che l'app non conosce ancora per nome
  altri_nomi    text check (length(altri_nomi) <= 200),
  rettifiche    numeric(10,2) not null default 0,   -- con il segno dell'EBS
  rit_acconto   numeric(10,2) not null default 0,   -- le ritenute sono positive quando tolgono
  rit_previdenza numeric(10,2) not null default 0,
  iva           numeric(10,2) not null default 0,
  incassato     numeric(10,2) not null,             -- «Totale Generale» dell'EBS, può essere sotto zero
  caricato_il   timestamptz not null default now(),
  primary key (user_id, mese),
  constraint bonus_mese_torna check (premio + rsc + bronze + csi + altri + rettifiche - rit_acconto - rit_previdenza + iva = incassato)
);
comment on table public.bonus_mese is 'I bonus Amway del mese letti dall''EBS (26/12/2026). Solo importi, mai nomi.';
create table public.bonus_obiettivi (
  user_id  uuid not null references public.utenti(id) on delete cascade,
  anno     smallint not null check (anno between 2000 and 2100),
  importo  numeric(10,2) not null check (importo > 0),
  primary key (user_id, anno)
);

alter table public.bonus_mese enable row level security;
alter table public.bonus_obiettivi enable row level security;
create policy "bonus_mese_own" on public.bonus_mese
  for all to authenticated using (user_id = public.utente_corrente() or public.is_admin())
  with check (user_id = public.utente_corrente() or public.is_admin());
create policy "bonus_obiettivi_own" on public.bonus_obiettivi
  for all to authenticated using (user_id = public.utente_corrente() or public.is_admin())
  with check (user_id = public.utente_corrente() or public.is_admin());
revoke all on public.bonus_mese, public.bonus_obiettivi from public, anon;
grant select, insert, update, delete on public.bonus_mese, public.bonus_obiettivi to authenticated, service_role;
