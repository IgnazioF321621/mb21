-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 253 (Ignazio 10/12/2026: «nella scheda del nome di qualsiasi lista… sempre con il metodo dell'elenco a scendere… in una, massimo due parole»;
-- «deve servire soprattutto per un corretto invio a Claude per una risposta precisa del prompt»): «Quello che so di lui/lei».
-- SOLO AGGIUNTA: un campo nuovo facoltativo in `contatti`, vuoto per tutte le schede. Nessuna vista, regola, funzione o trigger cambia.
-- Le regole di accesso di `contatti` valgono anche per il campo nuovo (i GRANT della tabella coprono tutte le colonne, come per `da_rubrica`).
-- Forma (la scrive e la legge l'app, lista.js `quelloCheSo` / `cambiaQuelloCheSo`):
--   { "relazione": "famiglia|amico|conoscente|nuovo|ex_collega|referral", "lavoro": "si|se_chiede|no",
--     "personalita": ["sanguigno"|"collerico"|"melanconico"|"flemmatico", al massimo 2],
--     "so": { "famiglia": "riga breve", "lavoro": …, "interessi": …, "sogno": …, "compleanno": …, "citta": …, "orari": …, "dubbi": … },
--     "delicato": true|false, "delicato_nota": "nota breve e neutra" }
-- Il controllo chiede solo un oggetto: le voci le pulisce l'app (una voce sconosciuta si ignora, non blocca il salvataggio).
-- PRIMA questa migrazione, POI l'app: l'app nuova legge `quello_che_so` nella scheda e nei prompt; senza il campo la lettura dei dati personali non riesce.
-- Per tornare indietro (il campo è nuovo, nessun dato di prima si perde): alter table public.contatti drop column quello_che_so;
-- Progetto: exwgjlhbhlgebkgxtanq (mb21). Si applica con `supabase db push`.
-- ═══════════════════════════════════════════════════════════

alter table public.contatti add column if not exists quello_che_so jsonb;
alter table public.contatti drop constraint if exists contatti_quello_che_so_oggetto;
alter table public.contatti add constraint contatti_quello_che_so_oggetto check (quello_che_so is null or jsonb_typeof(quello_che_so) = 'object');
comment on column public.contatti.quello_che_so is 'Nota Pagine 253: «Quello che so di lui/lei» (relazione, parlare di lavoro, personalità max 2, cosa so, momento delicato). Va nel blocco {{note_persona}} dei prompt. null = niente scritto.';

-- controllo finale: il campo c'è, è facoltativo e vuoto per tutti
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'contatti' and column_name = 'quello_che_so' and data_type = 'jsonb' and is_nullable = 'YES') then
    raise exception 'quello_che_so: il campo non è come previsto';
  end if;
end $$;
