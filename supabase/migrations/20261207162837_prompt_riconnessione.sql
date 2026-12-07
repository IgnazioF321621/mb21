-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 249 (Ignazio 07/12/2026: «un prompt che riprende la relazione, per tutte le categorie; può essere anche solo una telefonata di piacere»;
-- risposta: «prima spunti per la telefonata e poi un eventuale messaggio, basiamoci sempre sul materiale BSM»): il prompt «Riprendere la relazione».
--   1. una riga nuova in prompt_templates, categoria nuova 'Tutti' (ordine 200): compare in ogni scheda (Prospect, Partner, Clienti, Ex, Referral,
--      Non collegato, senza categoria; non negli Archiviati), dopo i prompt del suo momento. I prompt di prima non si toccano;
--   2. le voci della tendina «Il motivo per cui l{{o_a}} chiamo» in prompt_voci (nota 239).
-- La protezione e la storia ci sono già per tutta la tabella (nota 229): scrive solo l'Admin, il trigger prompt_templates_storia_trg salva la riga di prima;
-- spegnere: select public.prompt_spegni('Tutti'); riaccendere: select public.prompt_accendi('Tutti');
-- I segnaposto nuovi {{categoria}} {{ultimo_contatto}} {{contatti_recenti}} {{note_persona}} li riempie l'app (lista.js datiRelazione, pagina-lista.js datiPromptDi);
-- il materiale N21 (PLAT) lo aggiunge «Copia», come per gli altri prompt (TEMI_PROMPT.riconnessione), o la traccia scelta in «Basati su una traccia».
-- PRIMA si pubblica l'app, POI si applica questa migrazione (con l'app vecchia il prompt 'Tutti' non comparirebbe da nessuna parte: nessun danno).
-- Per tornare indietro: update public.prompt_templates set attivo = false where codice = 'riconnessione';
--   update public.prompt_voci set tolta_il = now() where codice = 'riconnessione' and tolta_il is null;
-- Progetto: exwgjlhbhlgebkgxtanq (mb21). Si applica con `supabase db push`.
-- ═══════════════════════════════════════════════════════════

insert into public.prompt_templates (codice, titolo, categoria, ordine, testo) values
('riconnessione', 'Riprendere la relazione', 'Tutti', 200, $t$Oggi è il {{oggi}}.
Sei un leader di N21 che mi aiuta a riprendere la relazione con una persona che conosco: una telefonata di piacere, per riconnetterci, senza secondi fini.
Persona: {{nome}} — {{categoria}}
L'ultimo contatto: {{ultimo_contatto}}
Gli ultimi contatti: {{contatti_recenti}}
Quello che so di {{lui_lei}}: {{note_persona}}
Il motivo per cui l{{o_a}} chiamo: [DA COMPILARE]
Preparami, in quest'ordine:
1) gli spunti per la telefonata: come aprire (2-3 frasi naturali, che chiedono di {{lui_lei}} e di come sta); 3-4 argomenti personali presi da quello che so e dagli ultimi contatti; 2-3 domande aperte per ascoltarl{{o_a}} davvero; come salutare lasciando la voglia di risentirci;
2) poi, solo se serve (se non risponde o se è meglio scrivere prima), un messaggio WhatsApp: al massimo 3 frasi, caldo, senza proposte.
Del lavoro si parla solo se è {{lui_lei}} a chiederlo. Consigli, mai pressione, nelle regole Amway. Dove c'è «non noto», tienine conto e non inventare.$t$)
on conflict (codice) do nothing;

insert into public.prompt_voci (codice, campo, testo, ordine) values
  ('riconnessione', 'Il motivo per cui l{{o_a}} chiamo', 'Solo per sapere come sta', 10),
  ('riconnessione', 'Il motivo per cui l{{o_a}} chiamo', 'Non ci sentiamo da tanto', 20),
  ('riconnessione', 'Il motivo per cui l{{o_a}} chiamo', 'Un compleanno o una ricorrenza', 30),
  ('riconnessione', 'Il motivo per cui l{{o_a}} chiamo', 'Una sua novità che ho saputo', 40),
  ('riconnessione', 'Il motivo per cui l{{o_a}} chiamo', 'Per ringraziarl{{o_a}}', 50)
on conflict do nothing;

-- controllo finale: il prompt c'è, attivo, categoria 'Tutti', con i segnaposto nuovi e il campo della tendina; le 5 voci ci sono
do $$
begin
  if not exists (select 1 from public.prompt_templates where codice = 'riconnessione' and attivo and categoria = 'Tutti'
      and testo like '%{{categoria}}%' and testo like '%{{ultimo_contatto}}%' and testo like '%{{contatti_recenti}}%' and testo like '%{{note_persona}}%'
      and testo like '%Il motivo per cui l{{o_a}} chiamo: [DA COMPILARE]%') then
    raise exception 'riconnessione: il prompt non è come previsto';
  end if;
  if (select count(*) from public.prompt_voci where codice = 'riconnessione' and campo = 'Il motivo per cui l{{o_a}} chiamo' and tolta_il is null) < 5 then
    raise exception 'riconnessione: mancano voci di «Il motivo per cui l{{o_a}} chiamo»';
  end if;
end $$;
