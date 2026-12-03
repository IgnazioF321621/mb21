-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 234 (Ignazio 03/12/2026, «si» alla riga «No Interesse il 15/01/2026 · contattato 1 volta · "Non ora", da ricontattare dal 15/01/2027»).
-- Solo update sul testo di 4 prompt Prospect (ripresa_no, prepara_telefonata, perche_no, primo_contatto):
--  a) la riga dell'esito usa il segnaposto nuovo {{com_e_andata}}, che l'app (lista.js, datiPromptProspect) scrive già in ordine:
--     esito e sua data · quante volte (1 volta / N volte) · «Non ora» e data di rientro (perche_no aggiunto su richiesta della Regia, 03/12);
--  b) aggiunta di Ignazio prima del rilascio (03/12): «Interesse mostrato» → «Cosa ho proposto» («metti solo: Cosa ho proposto»);
--     mai «WhatsApp», solo «messaggio»; la telefonata viene prima («la maggior parte dei contatti avviene tramite telefonata»):
--     in ripresa_no per ogni modo l'apertura per telefono e poi, se non risponde, il messaggio («si»); in primo_contatto «se non risponde, il primo messaggio».
-- Va applicata insieme alla versione dell'app che conosce {{com_e_andata}} (prima di allora resterebbe [DA COMPILARE]).
-- Il trigger della nota 229 (prompt_templates_storia) salva ogni versione di prima. Per tornare indietro (l'Admin, o la Regia dalla sessione diretta
-- del database): prompt_ripristina rimette l'ultima versione salvata, e qui ripresa_no e prepara_telefonata hanno 3 update, perche_no 2, primo_contatto 1;
-- più semplice riprendere da prompt_templates_storia il testo salvato da questa migrazione per primo (il più vecchio di oggi) per ognuno dei 4 codici.
-- ═══════════════════════════════════════════════════════════

-- a) la riga dell'esito
update public.prompt_templates
  set testo = replace(testo, 'Com''è andata: {{esito}} il {{data_esito}}, contattato {{contatti_fatti}} volte', 'Com''è andata: {{com_e_andata}}')
  where codice = 'ripresa_no';
update public.prompt_templates
  set testo = replace(testo, 'Ultimo esito: {{esito}} il {{data_esito}}, contattato {{contatti_fatti}} volte', 'Ultimo esito: {{com_e_andata}}')
  where codice = 'prepara_telefonata';
update public.prompt_templates
  set testo = replace(testo, 'Esito: {{esito}} il {{data_esito}}', 'Esito: {{com_e_andata}}')
  where codice = 'perche_no';

-- b) «Cosa ho proposto»
update public.prompt_templates
  set testo = replace(testo, 'Interesse mostrato: {{interesse}}', 'Cosa ho proposto: {{interesse}}')
  where codice in ('ripresa_no', 'perche_no', 'prepara_telefonata');

-- b) prima la telefonata, poi il messaggio (senza «WhatsApp»)
update public.prompt_templates
  set testo = replace(testo, 'Per ognuno scrivi il primo messaggio WhatsApp: breve', 'Per ognuno scrivi: 1) l''apertura per telefono, 2-3 frasi naturali che prima chiedono di lui; 2) se non risponde, il messaggio: breve')
  where codice = 'ripresa_no';
update public.prompt_templates
  set testo = replace(testo, 'se non risponde, il messaggio WhatsApp: breve', 'se non risponde, il messaggio: breve')
  where codice = 'prepara_telefonata';
update public.prompt_templates
  set testo = replace(testo, '2) il primo messaggio WhatsApp, breve', '2) se non risponde, il primo messaggio, breve')
  where codice = 'primo_contatto';

-- controllo finale: ogni cambio è entrato; nessun prompt dice più «contattato {{contatti_fatti}} volte», «{{esito}} il {{data_esito}}»,
-- «WhatsApp» o «Interesse mostrato»
do $$
begin
  if (select count(*) from public.prompt_templates where
          (codice = 'ripresa_no' and testo like '%Com''è andata: {{com_e_andata}}%' and testo like '%Cosa ho proposto: {{interesse}}%'
             and testo like '%Per ognuno scrivi: 1) l''apertura per telefono%2) se non risponde, il messaggio: breve%')
       or (codice = 'prepara_telefonata' and testo like '%Ultimo esito: {{com_e_andata}}%' and testo like '%Cosa ho proposto: {{interesse}}%'
             and testo like '%se non risponde, il messaggio: breve%')
       or (codice = 'perche_no' and testo like '%Esito: {{com_e_andata}}%' and testo like '%Cosa ho proposto: {{interesse}}%')
       or (codice = 'primo_contatto' and testo like '%2) se non risponde, il primo messaggio, breve%')) <> 4
     or exists (select 1 from public.prompt_templates where testo like '%contattato {{contatti_fatti}} volte%' or testo like '%{{esito}} il {{data_esito}}%'
                  or testo ilike '%whatsapp%' or testo ilike '%interesse mostrato%') then
    raise exception 'Nota 234: i prompt non sono come atteso';
  end if;
end $$;
