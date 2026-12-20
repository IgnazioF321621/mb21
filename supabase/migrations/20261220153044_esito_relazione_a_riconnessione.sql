-- Esito «Relazione» → «Riconnessione» (Ignazio 20/12/2026: «per la voce in agenda utilizziamo riconnessione, così si distingue da tutto»;
-- nella scheda «Relazione» ora è la voce di coppia, Sposato/a…). Come il 21/09 per «Telefono spento» (20260921152300): un nome solo ovunque.
-- MODIFICA di dati veri e di una vista esistente (CLAUDE.md § 4): solo con l'ok di Ignazio, si applica INSIEME alla pubblicazione dell'app
-- (l'app vecchia salverebbe ancora «Relazione», l'app nuova non lo riconoscerebbe più).
-- Dati del 20/12/2026: 39 azioni con esito «Relazione», 3 righe di `sequenze` (Prospect, Partner, Cliente · Contatto), 1 batteria del coach. Le colonne `chiave` sono calcolate.
-- 1) copia delle righe toccate in `copia_riconnessione` (RLS accesa senza regole, nessun permesso ad anon e authenticated)
-- 2) il nome nuovo in `azioni.esito`, `sequenze.fase` e nel coach della telefonata (`coach_batterie`); `esito_il` resta identico (il trigger lo toccherebbe dove è vuoto)
-- 3) la vista `azioni_conti` (cosa conta come Contatto; stessa regola di report.js → CONTATTO_PARLATO: si cambiano insieme), con gli stessi permessi
-- Per tornare indietro:
--   update public.azioni a set esito = 'Relazione' from public.copia_riconnessione k where k.tabella = 'azioni' and k.id = a.id::text;
--   update public.sequenze s set fase = 'Relazione' from public.copia_riconnessione k where k.tabella = 'sequenze' and k.id = s.id::text;
--   update public.coach_batterie b set batteria = k.dato from public.copia_riconnessione k where k.tabella = 'coach_batterie' and k.id = b.situazione;
--   e la vista di 20261029063500_esito_il_solo_fatti_davvero.sql con i permessi di 20261030200000_azioni_conti_solo_chi_e_entrato.sql

create table if not exists public.copia_riconnessione (tabella text not null, id text not null, valore text, esito_il date, dato jsonb, copiato_il timestamptz not null default now());
alter table public.copia_riconnessione enable row level security;
revoke all on public.copia_riconnessione from anon, authenticated;
comment on table public.copia_riconnessione is 'Copia delle righe con esito/fase «Relazione» prima del passaggio a «Riconnessione» (20/12/2026)';
insert into public.copia_riconnessione (tabella, id, valore, esito_il) select 'azioni', id::text, esito, esito_il from public.azioni where esito = 'Relazione';
insert into public.copia_riconnessione (tabella, id, valore) select 'sequenze', id::text, fase from public.sequenze where fase = 'Relazione';
insert into public.copia_riconnessione (tabella, id, dato) select 'coach_batterie', situazione, batteria from public.coach_batterie where batteria::text like '%"Relazione"%';

update public.azioni   set esito = 'Riconnessione' where esito = 'Relazione';
-- il trigger mb21_azione_esito_il, al cambio di esito, mette «oggi» dove esito_il è vuoto: si rimette com'era (il trigger non scatta su esito_il)
update public.azioni a set esito_il = k.esito_il from public.copia_riconnessione k
 where k.tabella = 'azioni' and k.id = a.id::text and a.esito_il is distinct from k.esito_il;
update public.sequenze set fase  = 'Riconnessione' where fase  = 'Relazione';
-- il coach della telefonata (coach_batterie, situazione «telefonata»): le voci sono per nome dell'esito (reazione, bussola, prossima, esiti…);
-- «"Relazione"» compare solo come nome esatto dell'esito (7 volte al 20/12), quindi si cambia così, chiavi ed elenchi insieme
update public.coach_batterie set batteria = replace(batteria::text, '"Relazione"', '"Riconnessione"')::jsonb, aggiornata_il = now() where batteria::text like '%"Relazione"%';

create or replace view public.azioni_conti with (security_invoker = true) as
 SELECT t.id, t.user_id, t.contatto_id, t.giorno, t.tipo_azione, t.modalita, t.esito, t.contatti,
    CASE WHEN t.tipo_azione = 'Piano Marketing'
         THEN (row_number() OVER (PARTITION BY t.user_id, t.inizio, t.modalita ORDER BY t.id) = 1)::integer
         ELSE 0 END AS pm
   FROM (
 SELECT a.id, a.user_id, a.contatto_id,
    g.giorno,
    a.tipo_azione, a.modalita, a.esito,
    (a.tipo_azione = 'Contatto')::integer AS contatti,
    a.inizio
   FROM azioni a
   CROSS JOIN LATERAL (SELECT CASE WHEN a.tipo_azione = 'Contatto' THEN a.esito_il   -- nota 139: solo il giorno in cui è stato fatto davvero
                                   ELSE (a.inizio AT TIME ZONE 'Europe/Rome')::date END AS giorno) g
  WHERE g.giorno >= date '2026-09-14'
    AND g.giorno <= (now() AT TIME ZONE 'Europe/Rome')::date
    AND ((a.tipo_azione = 'Contatto' AND coalesce(a.categoria, '') <> 'Partner'
          AND (a.esito = ANY (ARRAY['PM Fissato', 'Appuntamento', 'Ordine', 'Ordina da solo', 'Richiamare', 'Riconnessione', 'No Interesse', 'Consulenza Prodotti'])
               OR a.esito = 'Riordino' AND coalesce(a.completata, false)))
         OR (a.tipo_azione = 'Piano Marketing' AND a.esito = ANY (ARRAY['Presentazione', 'Dare Seguito', 'Iscrizione', 'No BuonFine', 'Prodotti'])))
   ) t;
revoke select, insert, update, delete, truncate, references, trigger on public.azioni_conti from anon;
grant select on public.azioni_conti to authenticated, service_role;

do $$ begin
  if exists (select 1 from public.azioni where esito = 'Relazione') or exists (select 1 from public.sequenze where fase = 'Relazione')
     or exists (select 1 from public.coach_batterie where batteria::text like '%"Relazione"%')
     or exists (select 1 from public.azioni a join public.copia_riconnessione k on k.tabella = 'azioni' and k.id = a.id::text where a.esito_il is distinct from k.esito_il) then
    raise exception 'Riconnessione: restano righe con «Relazione»';
  end if;
end $$;
