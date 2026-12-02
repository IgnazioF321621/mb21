-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 228 (Ignazio 02/12/2026): «Libreria Prompt» nella scheda Partner. Una tabella NUOVA (solo un'aggiunta: niente di esistente
-- cambia) con i testi dei prompt; i segnaposto {{campo}} li riempie l'app con i dati del partner, «Copia» li mette negli appunti.
-- Chi la legge: tutti quelli entrati nell'app (Ignazio e la partner, «tutto va per tutte e due»). Chi la scrive: solo l'Admin.
-- Segnaposto che l'app riempie: {{nome}} {{ruolo}} {{target}} {{azioni_recenti}} {{report}} {{data_ingresso}} {{sponsor}} {{data_call}}
-- {{impegni_scorsa_call}}; quelli senza dato restano visibili come [DA COMPILARE].
-- Per tornare indietro: `drop table public.prompt_templates;` (l'app, se la tabella manca, non mostra la riga «Prompt»).
-- ═══════════════════════════════════════════════════════════

create table if not exists public.prompt_templates (
  id uuid primary key default gen_random_uuid(),
  codice text not null unique,
  titolo text not null,
  categoria text not null default 'Partner',
  testo text not null,
  attivo boolean not null default true,
  ordine integer not null default 0,
  creato_il timestamptz not null default now()
);

alter table public.prompt_templates enable row level security;

create policy prompt_templates_leggi on public.prompt_templates
  for select to authenticated using (public.utente_corrente() is not null);
create policy prompt_templates_admin_scrive on public.prompt_templates
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.prompt_templates from public, anon;
grant select on public.prompt_templates to authenticated;
grant insert, update, delete on public.prompt_templates to authenticated;   -- passano solo con la regola dell'Admin
grant all on public.prompt_templates to service_role;

comment on table public.prompt_templates is 'Pagine 228: i prompt della Libreria Prompt nella scheda Partner (segnaposto {{campo}}); lettura per chi è entrato, scrittura solo Admin.';

insert into public.prompt_templates (codice, titolo, categoria, ordine, testo) values
('agenda_1a1', 'Agenda 1:1', 'Partner', 10, $t$Sei un leader di rete che prepara una call 1:1 produttiva con un partner.
Partner: {{nome}} — livello/ruolo: {{ruolo}}
Obiettivo/target attuale: {{target}}
Attività recenti: {{azioni_recenti}}
Risultati recenti: {{report}}
Sfide attuali: [DA COMPILARE]
Impegni della scorsa call: {{impegni_scorsa_call}}
Crea un'agenda di 30 minuti: 1) domanda di apertura specifica per lui/lei (non "come stai"), 2) verifica impegni precedenti, 3) priorità della settimana e dove serve aiuto, 4) un tema di crescita, 5) i miei punti (feedback, novità, decisioni), 6) prossimi passi chiari.
Tono conversazionale, non da interrogatorio. Se manca un'informazione, dillo, non inventare.$t$),
('feedback', 'Feedback costruttivo', 'Partner', 20, $t$Sei un leader esperto che dà feedback diretti, gentili e concreti.
Partner: {{nome}} — {{ruolo}}
Cosa sta facendo bene: [DA COMPILARE, 2-3 cose]
Dove è indietro (comportamenti concreti, non personalità): [DA COMPILARE]
Dati: target {{target}}, risultati {{report}}
Come si presenta una buona performance: [DA COMPILARE]
Scrivi un messaggio che: apre riconoscendo i punti di forza, descrive il divario con esempi concreti, spiega perché conta, propone 2-3 azioni per le prossime 2 settimane, chiude con la mia disponibilità ad aiutare. Tono rispettoso e diretto. Massimo 300 parole.$t$),
('piano_30_60_90', 'Piano 30-60-90 nuovo partner', 'Partner', 30, $t$Sei un esperto di onboarding per reti di partner.
Nuovo partner: {{nome}} — data ingresso: {{data_ingresso}} — sponsor: {{sponsor}}
Situazione di partenza e obiettivo: {{target}} / [DA COMPILARE]
Strumenti che userà: MB21 e [DA COMPILARE]
Crea un piano 30-60-90 giorni: giorni 1-30 (cosa imparare, chi incontrare, cosa osservare), 31-60 (primi risultati autonomi, traguardi), 61-90 (autonomia, criteri di successo).
Aggiungi una "guida di sopravvivenza del giorno 1": le 5 cose da sapere subito.$t$),
('follow_up', 'Follow-up dopo la call', 'Partner', 40, $t$Sei un leader che scrive follow-up chiari e caldi dopo ogni call.
Partner: {{nome}} — data call: {{data_call}}
Note/trascrizione della call: [DA INCOLLARE]
Scrivi un messaggio con: breve riepilogo (3-5 frasi), ogni accordo o decisione presa, azioni (chi fa cosa entro quando), domande ancora aperte, prossimo contatto.
Tono professionale, caldo, preciso. Massimo 300 parole.
Non aggiungere nulla che non sia stato detto. Se qualcosa era vago, segnalalo come "da confermare".$t$)
on conflict (codice) do nothing;
