-- Nota Azioni 085 (Ignazio 10/12/2026: «deve essere per tutte le categorie possibili»): l'esito «Relazione» del Contatto anche per Partner e Clienti.
-- AGGIUNTA di due righe in `sequenze` (come per «Ordina da solo», migrazione 20261008141200): senza la riga registra_esito dalla coda
-- risponderebbe «Fase non trovata». Stesso comportamento del Prospect: rientro in coda a 20 giorni (agenda.js GIORNI_RELAZIONE: se cambia uno,
-- cambia l'altro). Le righe che ci sono già non si toccano. Nel conteggio dei contatti (vista azioni_conti) non cambia niente:
-- per i Clienti «Relazione» conta già, le telefonate ai Partner non contano (come oggi).
insert into public.sequenze (categoria, tipo_azione, fase, coach, giorni_rientro, area) values
  ('Partner', 'Contatto', 'Relazione', 'Riprendere il rapporto', 20, 'Attività'),
  ('Cliente', 'Contatto', 'Relazione', 'Riprendere il rapporto', 20, 'Prodotti')
on conflict (chiave) do nothing;
