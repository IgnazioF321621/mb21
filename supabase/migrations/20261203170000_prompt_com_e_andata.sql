-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 234 (Ignazio 03/12/2026, «si» alla riga «No Interesse il 15/01/2026 · contattato 1 volta · "Non ora", da ricontattare dal 15/01/2027»).
-- Solo update sul testo di 2 prompt (ripresa_no, prepara_telefonata): la riga dell'esito usa il segnaposto nuovo {{com_e_andata}}, che l'app
-- (lista.js, datiPromptProspect) scrive già in ordine: esito e sua data · quante volte (1 volta / N volte) · «Non ora» e data di rientro.
-- Va applicata insieme alla versione dell'app che conosce {{com_e_andata}} (prima di allora resterebbe [DA COMPILARE]).
-- Il trigger della nota 229 (prompt_templates_storia) salva le righe di prima. Per tornare indietro (l'Admin, o la Regia dalla sessione diretta del database):
--   select public.prompt_ripristina('ripresa_no'); select public.prompt_ripristina('prepara_telefonata');
-- ═══════════════════════════════════════════════════════════

update public.prompt_templates
  set testo = replace(testo, 'Com''è andata: {{esito}} il {{data_esito}}, contattato {{contatti_fatti}} volte', 'Com''è andata: {{com_e_andata}}')
  where codice = 'ripresa_no';
update public.prompt_templates
  set testo = replace(testo, 'Ultimo esito: {{esito}} il {{data_esito}}, contattato {{contatti_fatti}} volte', 'Ultimo esito: {{com_e_andata}}')
  where codice = 'prepara_telefonata';

-- controllo finale: le 2 righe usano il segnaposto nuovo e nessun prompt dice più «contattato {{contatti_fatti}} volte»
do $$
begin
  if (select count(*) from public.prompt_templates where (codice = 'ripresa_no' and testo like '%Com''è andata: {{com_e_andata}}%')
        or (codice = 'prepara_telefonata' and testo like '%Ultimo esito: {{com_e_andata}}%')) <> 2
     or exists (select 1 from public.prompt_templates where testo like '%contattato {{contatti_fatti}} volte%') then
    raise exception 'Nota 234: i prompt non sono come atteso';
  end if;
end $$;
