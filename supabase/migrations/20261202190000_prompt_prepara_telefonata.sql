-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 230 (Ignazio 02/12/2026: «Io direi di creare come se fosse un primo contatto, però aggiungendo il quarto prompt: "Prepara la telefonata"»).
-- Solo un'aggiunta: il prompt P8 in `prompt_templates`, categoria 'Prospect', per le schede Prospect «in corso» (già contattate, senza un no e non in
-- «Non ora»), dove l'app lo mostra prima di «Il primo contatto». Vale la protezione della nota 229 (trigger con la storia, prompt_spegni('Prospect')).
-- Segnaposto in più: {{prossimo_contatto}} (la prossima azione in programma con lui). Da applicare dopo 20261202183000_prompt_prospect.sql.
-- Per spegnere solo questo prompt (sessione diretta o Admin):
--   update public.prompt_templates set attivo = false where codice = 'prepara_telefonata';   -- si riaccende con prompt_ripristina('prepara_telefonata')
-- Per toglierlo del tutto: delete from public.prompt_templates where codice = 'prepara_telefonata';
-- ═══════════════════════════════════════════════════════════

insert into public.prompt_templates (codice, titolo, categoria, ordine, testo) values
('prepara_telefonata', 'Prepara la telefonata', 'Prospect', 125, $t$Sei un leader di rete che aiuta a preparare una telefonata con una persona già contattata, per riprendere da dove si era rimasti, con rispetto e senza pressione.
Persona: {{nome}} — {{profilo}}
Interesse mostrato: {{interesse}}
Ultimo esito: {{esito}} il {{data_esito}}, contattato {{contatti_fatti}} volte
Prossimo contatto in programma: {{prossimo_contatto}}
Storia dei contatti: {{storia}}
Note: {{note}}
Ultimo incontro: {{ultimo_incontro}}
Motivo o dubbio detto, se lo sappiamo: {{motivo_no}}
Cosa voglio ottenere da questa chiamata: [DA COMPILARE]
Preparami:
1) l'apertura, 2-3 frasi naturali che prima chiedono di lui e poi riprendono da dove eravamo rimasti;
2) 3 domande da fare per capire a che punto è;
3) cosa evitare in questa chiamata;
4) se non risponde, il messaggio WhatsApp: breve (massimo 3 frasi), caldo, senza insistere.
Consigli, mai pressione, nelle regole Amway. Se manca un'informazione, dillo, non inventare.$t$)
on conflict (codice) do nothing;
