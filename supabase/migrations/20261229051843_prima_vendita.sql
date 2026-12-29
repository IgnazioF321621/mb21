-- ═══════════════════════════════════════════════════════════
-- Riepilogo della domenica (piano vendite, Ignazio 29/12/2026: «ok» sul disegno): la prima vendita da seguire il lunedì.
-- SOLO AGGIUNTE: due campi facoltativi in obiettivi_settimana (una riga per persona, regole di accesso e permessi di sempre).
--   prima_vendita     la persona scelta la domenica in Oggi. Se la scheda sparisce, il campo si svuota.
--   prima_vendita_il  il lunedì per cui è stata scelta: vale solo quel giorno.
-- Per tornare indietro: alter table public.obiettivi_settimana drop column prima_vendita, drop column prima_vendita_il;
-- ═══════════════════════════════════════════════════════════

alter table public.obiettivi_settimana
  add column prima_vendita uuid references public.contatti(id) on delete set null,
  add column prima_vendita_il date;
comment on column public.obiettivi_settimana.prima_vendita is 'La prima vendita da seguire, scelta la domenica in Oggi (29/12/2026). Vuoto = non scelta.';
comment on column public.obiettivi_settimana.prima_vendita_il is 'Il lunedì per cui vale prima_vendita (29/12/2026).';
