-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 236 (Ignazio 05/12/2026, «si» alla proposta): i 4 prompt Prospect più utili.
-- Solo update sul testo di prompt_templates:
--  · ripresa_no riscritto come percorso: obiettivo, telefonata in 4 passi, messaggio se non risponde, segnali di apertura e chiusura;
--    «L'ultima cosa che so di lei/lui» al posto di «Cosa è cambiato da allora», e la riga dell'evento per l'invito;
--  · prepara_telefonata, perche_no, primo_contatto: «Oggi è il …» in testa, lei/lui ({{lui_lei}}) e la frase sul «non noto».
-- I segnaposto nuovi {{oggi}}, {{lui_lei}}, {{o_a}} li riempie l'app (lista.js, datiPromptProspect, dalla stessa versione):
-- PRIMA si pubblica l'app, POI si applica questa migrazione (con l'app vecchia uscirebbero [DA COMPILARE]).
-- Il trigger della nota 229 (prompt_templates_storia) salva le righe di prima. Per tornare indietro (l'Admin, o la Regia dalla sessione
-- diretta del database), una volta per codice: select public.prompt_ripristina('<codice>');   -- ripresa_no, prepara_telefonata, perche_no, primo_contatto
-- ═══════════════════════════════════════════════════════════

update public.prompt_templates set testo = $t$Oggi è il {{oggi}}.
Sei un leader di N21 che mi aiuta a ricontattare una persona che mi ha detto no, con rispetto e senza pressione.
Persona: {{nome}} — {{profilo}}
Cosa ho proposto: {{interesse}}
Com'è andata: {{com_e_andata}}
Storia dei contatti: {{storia}}
Note: {{note}}
Motivo del no, se lo sappiamo: {{motivo_no}}
L'ultima cosa che so di {{lui_lei}}: [DA COMPILARE]
Evento a cui potrei invitarl{{o_a}}: [DA COMPILARE]
Obiettivo: capire se oggi c'è apertura e, se c'è, invitarl{{o_a}}; se non c'è, chiudere bene e lasciare la porta aperta.
Preparami un percorso unico, non opzioni separate:
1) la telefonata in 4 passi: a) l'apertura, 2-3 frasi naturali con domande su di {{lui_lei}} e su come sta adesso; b) 2 domande per capire se c'è apertura; c) se c'è, l'invito, con le parole da dire (se l'evento è «non noto», un incontro da fissare insieme); d) se non c'è, una chiusura gentile che lascia la porta aperta;
2) se non risponde, il messaggio: al massimo 3 frasi, caldo, solo per riaprire il dialogo, senza proposte;
3) i segnali di apertura e di chiusura da riconoscere mentre parlo con {{lui_lei}}.
Consigli, mai pressione, senza promesse di guadagno, nelle regole Amway. Dove c'è «non noto», tienine conto e non inventare.$t$
  where codice = 'ripresa_no' and testo like 'Sei un leader di N21 che aiuta a riprendere i contatti con chi ha detto no%';

update public.prompt_templates set testo = 'Oggi è il {{oggi}}.' || E'\n' ||
    replace(replace(testo,
      'che prima chiedono di lui e poi', 'che prima chiedono di {{lui_lei}} e poi'),
      'Se manca un''informazione, dillo, non inventare.', 'Dove c''è «non noto», tienine conto e non inventare.')
  where codice = 'prepara_telefonata' and testo not like 'Oggi è il%';

update public.prompt_templates set testo = 'Oggi è il {{oggi}}.' || E'\n' ||
    replace(replace(testo,
      '1) cosa gli interessava davvero', '1) cosa interessava davvero a {{lui_lei}}'),
      'Se le note sono poche, dillo.', 'Se le note sono poche o «non note», dillo.')
  where codice = 'perche_no' and testo not like 'Oggi è il%';

update public.prompt_templates set testo = 'Oggi è il {{oggi}}.' || E'\n' ||
    replace(replace(replace(replace(testo,
      'Come la conosciamo:', 'Come ci conosciamo:'),
      'Prima mettiti nei suoi panni: cosa sta vivendo una persona così adesso, cosa le farebbe piacere sentirsi dire, cosa la metterebbe sulla difensiva.',
      'Prima mettiti nei suoi panni: cosa sta vivendo adesso, cosa sarebbe bello sentirsi dire, cosa metterebbe sulla difensiva.'),
      'che chiedono di lei prima di parlare di altro', 'che chiedono di {{lui_lei}} prima di parlare di altro'),
      'Se manca un''informazione, dillo, non inventare.', 'Dove c''è «non noto», tienine conto e non inventare.')
  where codice = 'primo_contatto' and testo not like 'Oggi è il%';

-- controllo finale: i 4 prompt hanno la data in testa e i pezzi nuovi; nessuno ha più le frasi vecchie
do $$
begin
  if (select count(*) from public.prompt_templates where testo like 'Oggi è il {{oggi}}.%' and (
          (codice = 'ripresa_no' and testo like '%L''ultima cosa che so di {{lui_lei}}: [DA COMPILARE]%' and testo like '%la telefonata in 4 passi%'
             and testo like '%i segnali di apertura e di chiusura%')
       or (codice = 'prepara_telefonata' and testo like '%che prima chiedono di {{lui_lei}} e poi%' and testo like '%Dove c''è «non noto»%')
       or (codice = 'perche_no' and testo like '%1) cosa interessava davvero a {{lui_lei}}%' and testo like '%poche o «non note», dillo.%')
       or (codice = 'primo_contatto' and testo like '%Come ci conosciamo:%' and testo like '%cosa sarebbe bello sentirsi dire%'
             and testo like '%che chiedono di {{lui_lei}} prima%' and testo like '%Dove c''è «non noto»%'))) <> 4
     or exists (select 1 from public.prompt_templates where categoria = 'Prospect' and (testo like '%Cosa è cambiato da allora%'
          or testo like '%Proponi 3 modi diversi%' or testo like '%Se manca un''informazione, dillo%' or testo like '%chiedono di lui %'
          or testo like '%chiedono di lei %' or testo like '%cosa gli interessava%' or testo like '%Come la conosciamo%')) then
    raise exception 'Nota 236: i prompt non sono come atteso';
  end if;
end $$;
