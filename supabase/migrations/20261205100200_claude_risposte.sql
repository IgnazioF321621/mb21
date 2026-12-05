-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 235 (Ignazio 05/12/2026, «ok» alla proposta): «Incolla la risposta di Claude».
-- Tabella nuova claude_risposte: la risposta di Claude incollata nella scheda della persona, con il prompt da cui viene e la data.
-- Solo un'aggiunta: nessuna tabella esistente cambia. Non è un'azione (non tocca «ultima azione», conti di Report e Griglia,
-- «Contatti fatti» né quale prompt si propone) e non è la nota della scheda.
-- Regole come coach_note: ognuno le proprie, l'Admin tutte (anche dal Partner Select); in più la persona deve essere di chi salva.
-- Le risposte sono dati veri dei partner: stanno solo qui, mai nel repo.
-- Per togliere tutto (la Regia, dalla sessione diretta del database; prima l'app con l'interruttore spento):
--   drop table if exists public.claude_risposte;
-- ═══════════════════════════════════════════════════════════

create table public.claude_risposte (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.utenti(id) on delete cascade,      -- di chi è la persona (come coach_note)
  contatto_id   uuid not null references public.contatti(id) on delete cascade,
  prompt_codice text not null,                                                      -- prompt_templates.codice (es. ripresa_no)
  prompt_titolo text not null,                                                      -- il titolo com'era al momento (es. «Riprendere un no»)
  testo         text not null check (char_length(btrim(testo)) between 1 and 8000),
  creata_il     timestamptz not null default now()
);

create index claude_risposte_contatto on public.claude_risposte (contatto_id, creata_il desc);

alter table public.claude_risposte enable row level security;

create policy "claude_risposte_own" on public.claude_risposte
  for all using (user_id = public.utente_corrente() or public.is_admin())
  with check ((user_id = public.utente_corrente() or public.is_admin())
    and exists (select 1 from public.contatti k where k.id = contatto_id and k.user_id = claude_risposte.user_id));

-- Permessi (dal 30/10/2026 servono espliciti). Niente anon: prima di entrare l'app non legge tabelle.
grant select, insert, update, delete on public.claude_risposte to authenticated, service_role;
