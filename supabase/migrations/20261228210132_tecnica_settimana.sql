-- ═══════════════════════════════════════════════════════════
-- La tecnica della settimana in Oggi (Ignazio 28/12/2026: «ok» sul disegno). SOLO UN'AGGIUNTA: una tabella nuova, niente di ciò che c'è cambia.
--   Una riga per persona e per settimana. `programma` = il primo lunedì del programma a cui la settimana appartiene.
--   `capitolo` e `traccia` = gli id di n21_plat (collegati, non copiati; senza vincolo, così n21_plat si aggiorna come sempre).
--   Ognuno legge le sue righe e può scrivere solo la risposta della domenica; il programma si carica da fuori (i testi non stanno nell'archivio).
-- PRIMA questa migrazione, POI l'app. Per tornare indietro: drop table public.tecnica_settimana;
-- ═══════════════════════════════════════════════════════════

create table public.tecnica_settimana (
  user_id     uuid not null references public.utenti(id) on delete cascade,
  lunedi      date not null check (extract(isodow from lunedi) = 1),
  programma   date not null check (extract(isodow from programma) = 1 and programma <= lunedi),
  tema        text not null,
  tecnica     text not null,
  frase       text not null,
  nota        text,
  capitolo    text,
  traccia     text,
  chiamate    text check (chiamate in ('0', '1-4', '5+')),
  esito       text check (esito in ('tengo', 'cambio')),
  risposto_il timestamptz,
  primary key (user_id, lunedi),
  check ((chiamate is null) = (esito is null))
);
comment on table public.tecnica_settimana is 'La tecnica della settimana in Oggi (28/12/2026): il programma e la risposta della domenica. Senza righe, Oggi non cambia.';
alter table public.tecnica_settimana enable row level security;
create policy "tecnica_settimana_legge" on public.tecnica_settimana for select to authenticated using (user_id = public.utente_corrente());
create policy "tecnica_settimana_risponde" on public.tecnica_settimana for update to authenticated using (user_id = public.utente_corrente()) with check (user_id = public.utente_corrente());
revoke all on public.tecnica_settimana from public, anon, authenticated;
grant select on public.tecnica_settimana to authenticated;
grant update (chiamate, esito, risposto_il) on public.tecnica_settimana to authenticated;
grant select, insert, update, delete on public.tecnica_settimana to service_role;
