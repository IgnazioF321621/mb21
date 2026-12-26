-- ═══════════════════════════════════════════════════════════
-- Ignazio 26/12/2026: «esporta per Claude, importa da Claude», come in Neatnik.
-- In Oggi «Esporta per Claude» scrive qui un prompt pronto per ogni persona scelta; Claude, dalla chat del progetto, legge le righe
-- senza risposta e scrive `risposta` (docs/prepara_contatti.md); «Importa da Claude» le porta nelle schede e svuota le righe.
-- Solo aggiunte: una tabella, una funzione e un campo facoltativo in `utenti`. Nessun dato cambia.
-- `utenti.chat_claude` = l'indirizzo della chat del progetto: chi non ce l'ha non vede «Esporta». Per accenderlo a un'altra persona basta
-- scrivere il suo, senza toccare l'app. L'indirizzo si scrive solo nel database, mai nell'archivio.
-- Per togliere tutto: drop function public.claude_importa(); drop table public.claude_richieste; alter table public.utenti drop column chat_claude;
-- ═══════════════════════════════════════════════════════════

alter table public.utenti add column chat_claude text check (chat_claude like 'https://claude.ai/%');

create table public.claude_richieste (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.utenti(id) on delete cascade,
  contatto_id   uuid not null references public.contatti(id) on delete cascade,
  prompt_codice text not null,
  prompt_titolo text not null,
  testo         text not null check (char_length(testo) between 1 and 60000),
  creata_il     timestamptz not null default now(),
  risposta      text check (char_length(btrim(risposta)) between 1 and 8000),   -- come claude_risposte.testo
  risposta_il   timestamptz,
  unique (user_id, contatto_id)   -- una sola richiesta aperta per persona: esportarla di nuovo la sostituisce
);

alter table public.claude_richieste enable row level security;

-- Scrive solo chi ha una chat (la mette l'Admin): il testo di una richiesta lo legge un Claude che può aprire il database
create policy "claude_richieste_own" on public.claude_richieste
  for all using (user_id = public.utente_corrente())
  with check (user_id = public.utente_corrente()
    and exists (select 1 from public.utenti u where u.id = claude_richieste.user_id and u.chat_claude is not null)
    and exists (select 1 from public.contatti k where k.id = contatto_id and k.user_id = claude_richieste.user_id));

revoke all on public.claude_richieste from anon;
grant select, insert, update, delete on public.claude_richieste to authenticated, service_role;

-- Le risposte pronte passano nelle schede e le richieste si cancellano, tutto insieme: un doppio tocco o due dispositivi non fanno doppioni.
-- Con i permessi di chi chiama: valgono le regole delle due tabelle.
create function public.claude_importa() returns setof public.claude_risposte
language sql volatile security invoker set search_path = '' as $$
  with pronte as (
    delete from public.claude_richieste
     where user_id = public.utente_corrente() and risposta is not null
    returning user_id, contatto_id, prompt_codice, prompt_titolo, risposta
  )
  insert into public.claude_risposte (user_id, contatto_id, prompt_codice, prompt_titolo, testo)
  select p.user_id, p.contatto_id, p.prompt_codice, p.prompt_titolo, p.risposta
    from pronte p join public.contatti k on k.id = p.contatto_id and k.user_id = p.user_id
  returning *;
$$;
revoke execute on function public.claude_importa() from public, anon;
grant execute on function public.claude_importa() to authenticated, service_role;
