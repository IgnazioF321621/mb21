-- ════════════════════════════════════════════════════════════════════════════
-- Nota Pagine 220 (Ignazio 29/11/2026, «Sì, aggiungi "Ogni giorno"»): le ABITUDINI di MB Plan sono i compiti che si ripetono.
-- `cose_da_fare.ripeti` accetta anche 'giorno' (Ogni giorno), oltre a 'settimana' e 'mese': spuntato, il compito ricompare da solo il giorno dopo
-- (regola in agenda.js, prossimaRipetizione) e la sezione «Abitudini» conta la serie 🔥.
-- È una MODIFICA di una regola che c'è già (approvata da Ignazio il 29/11): si allarga solo l'elenco dei valori ammessi, le righe di oggi restano
-- valide. L'app online non scrive 'giorno', quindi si può applicare subito prima della pubblicazione. Nessun permesso da aggiungere.
-- ════════════════════════════════════════════════════════════════════════════

alter table public.cose_da_fare drop constraint if exists cose_da_fare_ripeti_check;
alter table public.cose_da_fare
  add constraint cose_da_fare_ripeti_check check (ripeti is null or ripeti in ('giorno', 'settimana', 'mese'));
