-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 247 (Ignazio 07/12/2026, «A»: il prompt di Evernote non cambia, MB21 prende più materiale dalle note così come sono;
-- limite di 20.000 caratteri con il taglio a fine paragrafo e «(continua nella nota)»).
-- Una colonna nuova, facoltativa, in n21_plat: plat_intero = tutta la sezione PLAT pulita (titoli dei punti e sottotitoli coi loro paragrafi,
-- riquadri, Azioni, Termini; niente trascrizione, niente riga «MB21:»). La riempie tools/plat/plat_sql.py (anche con --parziale, la routine
-- «MB21 aggiorna materiale N21»), che taglia da solo oltre i 20.000 caratteri. La legge solo «Basati su una traccia» (nota 246), una riga
-- per volta quando si sceglie la traccia; il materiale automatico resta il PLAT corto (`plat`). Vuota = si usa il corto, come prima.
-- Solo un'aggiunta: RLS, permessi e funzioni della tabella non cambiano (lettura per chi è entrato, scrittura Admin).
-- PRIMA questa migrazione, POI l'app e la routine nuove (la routine scrive la colonna). La prima volta la riempie un tocco su «Aggiorna ora»:
-- la routine ricarica le note con plat_intero vuoto.
-- Per tornare indietro: alter table public.n21_plat drop column if exists plat_intero;
-- Progetto: exwgjlhbhlgebkgxtanq (mb21). Si applica con `supabase db push`.
-- ═══════════════════════════════════════════════════════════

alter table public.n21_plat add column if not exists plat_intero text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'n21_plat_intero_lungo') then
    alter table public.n21_plat add constraint n21_plat_intero_lungo check (plat_intero is null or char_length(plat_intero) <= 20000);
  end if;
end $$;

comment on column public.n21_plat.plat_intero is 'Nota Pagine 247: la sezione PLAT intera e pulita (max 20.000 caratteri), solo per «Basati su una traccia»';
