-- Ignazio 26/12/2026 (specifica «Coach Contatti»): al primo contatto si va per l'attività, mai per i prodotti; e nei prompt Prospect una riga per
-- l'ultimo messaggio scritto, con le parole esatte (così Claude non lo contraddice). Solo update del testo di 3 righe di prompt_templates.
-- Da applicare al rilascio, dopo l'app. Il trigger della nota 229 salva la versione di prima; indietro, una volta per codice:
--   select public.prompt_ripristina('primo_contatto');   -- e 'prepara_telefonata', 'ripresa_no'
update public.prompt_templates set testo = replace(replace(testo,
    '(per esempio: risentirsi da amici · un consiglio sui prodotti · la curiosità per un progetto)', '(per esempio: risentirsi da amici · la curiosità per un progetto; mai i prodotti: al primo contatto si va per l''attività)'),
    E'\nPrima mettiti nei suoi panni', E'\nL''ultimo messaggio che ho scritto a {{lui_lei}}, parole esatte: [DA COMPILARE]\nPrima mettiti nei suoi panni')
  where codice = 'primo_contatto' and testo not like '%parole esatte%';
update public.prompt_templates set testo = replace(testo,
    E'\nCosa voglio ottenere', E'\nL''ultimo messaggio che ho scritto a {{lui_lei}}, parole esatte: [DA COMPILARE]\nCosa voglio ottenere')
  where codice = 'prepara_telefonata' and testo not like '%parole esatte%';
update public.prompt_templates set testo = replace(testo,
    E'\nEvento a cui', E'\nL''ultimo messaggio che ho scritto a {{lui_lei}}, parole esatte: [DA COMPILARE]\nEvento a cui')
  where codice = 'ripresa_no' and testo not like '%parole esatte%';
do $$
begin
  if (select count(*) from public.prompt_templates where codice in ('primo_contatto', 'prepara_telefonata', 'ripresa_no') and testo like '%parole esatte: [DA COMPILARE]%') <> 3
     or exists (select 1 from public.prompt_templates where codice = 'primo_contatto' and testo like '%un consiglio sui prodotti%') then
    raise exception 'Coach Contatti: i prompt non sono come atteso';
  end if;
end $$;
