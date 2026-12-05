-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 237 (Ignazio 05/12/2026, «si va bene» alla proposta): i 4 prompt Partner più chiari.
-- Solo update sul testo di prompt_templates:
--  · agenda_1a1, feedback, piano_30_60_90 riscritti: «Oggi è il …», chi è ({{persona}}), il massimo con il mese ({{ruolo}}),
--    il prossimo traguardo con il mese e VPP/VPG detti per esteso ({{target}}), i fatti concreti dai dati ({{fatti}}),
--    la cosa personale dalla nota della scheda ({{note_scheda}}), da quanto è entrato ({{da_quanto}}), lei/lui ({{lui_lei}})
--    e la frase sul «non noto»;
--  · follow_up: «Oggi è il …» in testa e «Scrivi un messaggio per {{lui_lei}} con:».
-- I segnaposto nuovi li riempie l'app (lista.js, datiPrompt, dalla stessa versione):
-- PRIMA si pubblica l'app, POI si applica questa migrazione (con l'app vecchia uscirebbero [DA COMPILARE]).
-- Il trigger della nota 229 (prompt_templates_storia) salva le righe di prima. Per tornare indietro (l'Admin, o la Regia dalla sessione
-- diretta del database), una volta per codice: select public.prompt_ripristina('<codice>');   -- agenda_1a1, feedback, piano_30_60_90, follow_up
-- ═══════════════════════════════════════════════════════════

update public.prompt_templates set testo = $t$Oggi è il {{oggi}}.
Sei un leader di N21 che prepara una call 1:1 produttiva con un partner.
Partner: {{nome}} — {{persona}}
Il massimo che ha raggiunto: {{ruolo}}
Prossimo traguardo: {{target}}
Risultati recenti: {{report}}
Attività recenti con me: {{azioni_recenti}}
Fatti concreti dai dati: {{fatti}}
Impegni della scorsa call: {{impegni_scorsa_call}}
Una cosa personale di {{lui_lei}} (famiglia, passioni, un momento importante): {{note_scheda}}
Sfide attuali: [DA COMPILARE]
Crea un'agenda di 30 minuti: 1) una domanda di apertura su questa cosa personale (non «come stai»); 2) verifica degli impegni della scorsa call; 3) priorità della settimana e dove serve aiuto; 4) un tema di crescita, legato a uno dei fatti concreti qui sopra; 5) i miei punti (feedback, novità, decisioni); 6) prossimi passi chiari: chi fa cosa, entro quando.
Tono conversazionale, non da interrogatorio. VPP è il volume personale, VPG quello di gruppo. Dove c'è «non noto», tienine conto e non inventare.$t$
  where codice = 'agenda_1a1' and testo like 'Sei un leader di N21 che prepara una call 1:1%';

update public.prompt_templates set testo = $t$Oggi è il {{oggi}}.
Sei un leader di N21 esperto che dà feedback diretti, gentili e concreti.
Partner: {{nome}} — {{persona}}
Il massimo che ha raggiunto: {{ruolo}}
Prossimo traguardo: {{target}}
Risultati recenti: {{report}}
Fatti concreti dai dati: {{fatti}}
Cosa sta facendo bene (2-3 cose): [DA COMPILARE]
Dove è indietro, con un esempio concreto (per esempio «3 settimane senza una presentazione»): [DA COMPILARE]
Come si presenta una buona performance: [DA COMPILARE]
Scrivi un messaggio per {{lui_lei}} che: apre riconoscendo i punti di forza; descrive il divario con esempi concreti presi da qui sopra (se mancano, chiedimene uno: niente frasi generiche come «più costanza»); spiega perché conta; propone 2-3 azioni per le prossime 2 settimane; chiude con la mia disponibilità ad aiutare. Tono rispettoso e diretto. Massimo 300 parole. VPP è il volume personale, VPG quello di gruppo. Dove c'è «non noto», tienine conto e non inventare.$t$
  where codice = 'feedback' and testo like 'Sei un leader di N21 esperto che dà feedback%';

update public.prompt_templates set testo = $t$Oggi è il {{oggi}}.
Sei un leader di N21 esperto nell'avvio dei nuovi partner.
Nuovo partner: {{nome}} — {{persona}} — data d'ingresso: {{data_ingresso}} ({{da_quanto}}) — sponsor: {{sponsor}}
Prossimo traguardo: {{target}}
Risultati recenti: {{report}}
Il suo obiettivo, con parole sue: [DA COMPILARE]
Strumenti che userà: MB21 e [DA COMPILARE]
Crea un piano 30-60-90 giorni contando dalla data d'ingresso: giorni 1-30 (cosa imparare, chi incontrare, cosa osservare), 31-60 (primi risultati autonomi, traguardi), 61-90 (autonomia, criteri di successo).
Aggiungi una «guida di sopravvivenza del giorno 1»: le 5 cose da sapere subito.
VPP è il volume personale, VPG quello di gruppo. Dove c'è «non noto», tienine conto e non inventare.$t$
  where codice = 'piano_30_60_90' and testo like 'Sei un leader di N21 esperto nell''avvio dei nuovi partner.%';

update public.prompt_templates set testo = 'Oggi è il {{oggi}}.' || E'\n' ||
    replace(testo, 'Scrivi un messaggio con:', 'Scrivi un messaggio per {{lui_lei}} con:')
  where codice = 'follow_up' and testo not like 'Oggi è il%';

-- controllo finale: i 4 prompt hanno la data in testa e i pezzi nuovi; nessuno ha più le frasi vecchie
do $$
begin
  if (select count(*) from public.prompt_templates where testo like 'Oggi è il {{oggi}}.%' and (
          (codice = 'agenda_1a1' and testo like '%Fatti concreti dai dati: {{fatti}}%' and testo like '%{{note_scheda}}%' and testo like '%Partner: {{nome}} — {{persona}}%')
       or (codice = 'feedback' and testo like '%Fatti concreti dai dati: {{fatti}}%' and testo like '%Scrivi un messaggio per {{lui_lei}} che:%')
       or (codice = 'piano_30_60_90' and testo like '%({{da_quanto}})%' and testo like '%contando dalla data d''ingresso%')
       or (codice = 'follow_up' and testo like '%Scrivi un messaggio per {{lui_lei}} con:%' and testo like '%[DA INCOLLARE]%'))) <> 4
     or exists (select 1 from public.prompt_templates where categoria = 'Partner' and (testo like '%livello/ruolo%'
          or testo like '%Massimo raggiunto%' or testo like '%[DA COMPILARE, 2-3 cose]%' or testo like '%Dati: target {{target}}%'
          or testo like '%Situazione di partenza e obiettivo%')) then
    raise exception 'Nota 237: i prompt non sono come atteso';
  end if;
end $$;
