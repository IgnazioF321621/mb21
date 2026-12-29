-- ═══════════════════════════════════════════════════════════
-- Piano vendite 2027, punto 3 (Ignazio 29/12/2026: «ok» sul disegno): la promozione del mese, scritta da chi la usa, in Oggi.
-- SOLO AGGIUNTE: una tabella nuova, una riga per persona. MB21 non invia niente: l'app copia il messaggio, e lo manda la persona.
-- Ognuno vede e scrive solo la sua riga. Per tornare indietro: drop table public.promozione_mese;
-- ═══════════════════════════════════════════════════════════

create table public.promozione_mese (
  user_id       uuid primary key references public.utenti(id) on delete cascade,
  titolo        text not null check (char_length(titolo) between 1 and 60),
  per_chi       text check (char_length(per_chi) <= 120),
  messaggio     text not null check (char_length(messaggio) between 1 and 1000),
  scade         date,
  aggiornato_il timestamptz not null default now()
);
comment on table public.promozione_mese is 'La promozione del mese scritta dalla persona, in Oggi (29/12/2026). MB21 non invia niente: il messaggio si copia. scade vuoto = manca, e l''app lo dice prima di copiare.';
alter table public.promozione_mese enable row level security;
create policy "promozione_mese_own" on public.promozione_mese
  for all to authenticated using (user_id = public.utente_corrente())
  with check (user_id = public.utente_corrente());
revoke all on public.promozione_mese from public, anon;
grant select, insert, update, delete on public.promozione_mese to authenticated, service_role;
