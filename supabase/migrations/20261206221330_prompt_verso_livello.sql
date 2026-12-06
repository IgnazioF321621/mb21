-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 244 (Ignazio 06/12/2026, «A»: prime linee con i nomi; disegno visto, nessun cambio): il 5° prompt Partner,
-- «Verso il prossimo livello» (counseling: cosa dirgli per portarlo al livello dopo).
--   1. una riga nuova in prompt_templates (categoria 'Partner', ordine 50): i 4 prompt di prima non si toccano;
--   2. le voci della tendina «Il suo obiettivo» in prompt_voci (nota 239).
-- La protezione e la storia ci sono già per tutta la tabella (nota 229): scrive solo l'Admin, e il trigger prompt_templates_storia_trg salva
-- da solo la riga di prima a ogni modifica o cancellazione; si torna a una versione con select public.prompt_ripristina('verso_livello');
-- I segnaposto nuovi {{storico}} {{livello}} {{segni_vitali}} {{prime_linee}} li riempie l'app (lista.js testiLivello, pagina-lista.js livelloPromptDi,
-- con MB21Check.livelliDelPartner: lo stesso conto del Check, sul partner_id, anche per chi non usa l'app).
-- PRIMA si pubblica l'app, POI si applica questa migrazione (con l'app vecchia i quattro pezzi uscirebbero «non noto»).
-- Per tornare indietro: update public.prompt_templates set attivo = false where codice = 'verso_livello';
--   update public.prompt_voci set tolta_il = now() where codice = 'verso_livello' and tolta_il is null;
-- Progetto: exwgjlhbhlgebkgxtanq (mb21). Si applica con `supabase db push`.
-- ═══════════════════════════════════════════════════════════

insert into public.prompt_templates (codice, titolo, categoria, ordine, testo) values
('verso_livello', 'Verso il prossimo livello', 'Partner', 50, $t$Oggi è il {{oggi}}.
Sei un leader di N21 che prepara un counseling con un partner, per aiutarl{{o_a}} a salire al livello successivo.
Partner: {{nome}} — {{persona}} — nel gruppo dal {{data_ingresso}}
Il massimo che ha raggiunto: {{ruolo}}
Storico degli ultimi 12 mesi (VPP · VPG · bonus): {{storico}}
Livello raggiunto: {{livello}}
Prossimo livello, con i Segni Vitali del suo gruppo nel mese: {{segni_vitali}}
Le sue prime linee: {{prime_linee}}
Fatti concreti dai dati: {{fatti}}
Una cosa personale di {{lui_lei}}: {{note_scheda}}
Il suo obiettivo: [DA COMPILARE]
Prepara il counseling: 1) dove è oggi, in 3 righe, leggendo la tendenza dello storico; 2) dove può arrivare il mese prossimo, in modo realistico; 3) 2-3 passi concreti presi da quello che manca (chi, cosa, entro quando); 4) cosa dire a {{lui_lei}}: 3-4 domande aperte che l{{o_a}} portino a scegliere da sé, niente ordini; 5) come seguirl{{o_a}} nelle prossime 2 settimane: quando risentirsi e cosa guardare.
Tono da consiglio, mai da ordine. VPP è il volume personale, VPG quello di gruppo. Dove c'è «non noto», tienine conto e non inventare.$t$)
on conflict (codice) do nothing;

insert into public.prompt_voci (codice, campo, testo, ordine) values
  ('verso_livello', 'Il suo obiettivo', 'Leader 1° livello', 10),
  ('verso_livello', 'Il suo obiettivo', 'Il prossimo scaglione del bonus', 20),
  ('verso_livello', 'Il suo obiettivo', 'Leaders Club', 30),
  ('verso_livello', 'Il suo obiettivo', 'Executive Leader Club', 40),
  ('verso_livello', 'Il suo obiettivo', 'Produttore Argento', 50),
  ('verso_livello', 'Il suo obiettivo', 'Platino', 60),
  ('verso_livello', 'Il suo obiettivo', 'Un reddito in più ogni mese', 70),
  ('verso_livello', 'Il suo obiettivo', 'Più tempo per la famiglia', 80)
on conflict do nothing;

-- controllo finale: il prompt c'è, attivo, con i quattro segnaposto nuovi e il campo della tendina; le 8 voci ci sono
do $$
begin
  if not exists (select 1 from public.prompt_templates where codice = 'verso_livello' and attivo and categoria = 'Partner'
      and testo like '%{{storico}}%' and testo like '%{{livello}}%' and testo like '%{{segni_vitali}}%' and testo like '%{{prime_linee}}%'
      and testo like '%Il suo obiettivo: [DA COMPILARE]%') then
    raise exception 'verso_livello: il prompt non è come previsto';
  end if;
  if (select count(*) from public.prompt_voci where codice = 'verso_livello' and campo = 'Il suo obiettivo' and tolta_il is null) < 8 then
    raise exception 'verso_livello: mancano voci di «Il suo obiettivo»';
  end if;
end $$;
