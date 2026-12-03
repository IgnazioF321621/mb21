-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 233 (Ignazio 03/12/2026: «dobbiamo cambiare la dicitura di Leader di rete in Leader di N21»; alla domanda «solo i 4 prompt o tutti e 8?»: «tutti»).
-- Solo update sul testo di prompt_templates: cambia la prima frase («Sei un …») degli 8 prompt; il resto del testo e i segnaposto restano uguali.
-- Il trigger della nota 229 (prompt_templates_storia) salva le righe di prima.
-- Per tornare indietro (l'Admin, o la Regia dalla sessione diretta del database):
--   select public.prompt_ripristina('<codice>');   -- per ognuno degli 8 codici: rimette il testo di prima dalla storia
-- ═══════════════════════════════════════════════════════════

update public.prompt_templates set testo = replace(testo, 'Sei un leader di rete', 'Sei un leader di N21')
  where codice in ('agenda_1a1', 'ripresa_no', 'prepara_telefonata', 'primo_contatto') and testo like 'Sei un leader di rete%';
update public.prompt_templates set testo = replace(testo, 'Sei un leader esperto che dà feedback', 'Sei un leader di N21 esperto che dà feedback')
  where codice = 'feedback' and testo like 'Sei un leader esperto che dà feedback%';
update public.prompt_templates set testo = replace(testo, 'Sei un leader che scrive follow-up', 'Sei un leader di N21 che scrive follow-up')
  where codice = 'follow_up' and testo like 'Sei un leader che scrive follow-up%';
update public.prompt_templates set testo = replace(testo, 'Sei un leader esperto che rilegge', 'Sei un leader di N21 esperto che rilegge')
  where codice = 'perche_no' and testo like 'Sei un leader esperto che rilegge%';
update public.prompt_templates set testo = replace(testo, 'Sei un esperto di onboarding per reti di partner.', 'Sei un leader di N21 esperto nell''avvio dei nuovi partner.')
  where codice = 'piano_30_60_90' and testo like 'Sei un esperto di onboarding per reti di partner.%';

-- controllo finale: tutti e 8 cominciano con «Sei un leader di N21», nessuno dice più «leader di rete»
do $$
begin
  if (select count(*) from public.prompt_templates where codice in ('agenda_1a1', 'feedback', 'piano_30_60_90', 'follow_up', 'ripresa_no', 'perche_no', 'prepara_telefonata', 'primo_contatto')
        and testo like 'Sei un leader di N21%') <> 8
     or exists (select 1 from public.prompt_templates where testo ilike '%leader di rete%') then
    raise exception 'Nota 233: i prompt non sono come atteso';
  end if;
end $$;
