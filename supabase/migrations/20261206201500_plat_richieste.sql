-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 242 (Ignazio 06/12/2026, «A»: «tasto in admin che attivo solo io a mia scelta»): il tasto «Aggiorna ora» del materiale N21.
-- Solo un'aggiunta: la tabella nuova `plat_richieste`. Il tocco dell'Admin scrive una richiesta; la routine programmata sul Mac
-- («MB21 aggiorna materiale N21», istruzioni in docs/routine_materiale_n21.md) la trova, ricarica `n21_plat` dalle note di Evernote
-- (tools/plat/plat_sql.py --parziale) e scrive com'è andata (fatta_il, riuscita, esito). L'app online di adesso non la usa.
-- Legge e scrive solo l'Admin (anche nelle regole); la routine lavora dalla sessione diretta del database. Una sola richiesta aperta alla volta.
-- Costo zero: una lettura piccola all'apertura di Admin, una all'ora dalla routine.
-- Per tornare indietro: drop table if exists public.plat_richieste;
-- Progetto: exwgjlhbhlgebkgxtanq (mb21). Si applica con `supabase db push`.
-- ═══════════════════════════════════════════════════════════

create table public.plat_richieste (
  id          uuid primary key default gen_random_uuid(),
  chiesta_il  timestamptz not null default now(),
  chiesta_da  uuid default auth.uid(),
  iniziata_il timestamptz,                    -- la routine l'ha presa
  fatta_il    timestamptz,                    -- finita (riuscita o no)
  riuscita    boolean,
  esito       text check (char_length(esito) <= 500)   -- «3 tracce nuove, 2 aggiornate» o «Non riuscito: …»
);
create unique index plat_richieste_una_aperta on public.plat_richieste ((true)) where fatta_il is null;

alter table public.plat_richieste enable row level security;
create policy plat_richieste_admin_legge on public.plat_richieste
  for select to authenticated using (public.is_admin());
create policy plat_richieste_admin_chiede on public.plat_richieste
  for insert to authenticated with check (public.is_admin() and fatta_il is null and iniziata_il is null and riuscita is null and esito is null);
revoke all on public.plat_richieste from public, anon;
grant select, insert on public.plat_richieste to authenticated;
grant select, insert, update, delete on public.plat_richieste to service_role;
