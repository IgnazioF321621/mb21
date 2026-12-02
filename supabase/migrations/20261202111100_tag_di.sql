-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 226 (Ignazio 02/12/2026: «Per quanto riguarda i tag, dobbiamo ampliare, oltre a compito e note … anche nei feedback, abitudini,
-- ovunque ci sia #»). Una funzione NUOVA (solo un'aggiunta: niente tabelle, campi o regole cambiati): `tag_di(p_utente)` restituisce in UNA lettura
-- le righe della persona guardata che hanno un «#» in un testo libero, per la sezione Tag di MB Plan (si legge solo quando la sezione si apre).
--   cose        compiti e abitudini (cose_da_fare.testo; fuori Core, modelli e progetti, come la lettura di prima)
--   azioni      note, punti da trattare (punti) e feedback (riflessione) degli appuntamenti
--   spazi       nome della serata e punti da trattare
--   contatti    note della scheda (non eliminati)
--   coach       note Coach Yes (coach_note.testo)
--   sharing     note delle tracce condivise (condivisioni.note)
--   libri       note del libro nel Check (check_giorno.note_libro)
--   modelli     voci dei Modelli personali (modello_giorno.testo)
-- Al massimo 300 righe per gruppo, le più recenti. SECURITY INVOKER, come apri_agenda: valgono le regole di accesso di chi chiama, quindi ognuno
-- legge solo ciò che può già leggere (l'Admin anche il partner scelto nel Partner Select). Serve essere entrati nell'app.
-- Per tornare indietro: `drop function public.tag_di(uuid);` (l'app, se la funzione manca, legge compiti e note come prima).
-- ═══════════════════════════════════════════════════════════

create or replace function public.tag_di(p_utente uuid) returns jsonb
language plpgsql stable security invoker set search_path = public as $$
declare
  v uuid := coalesce(p_utente, public.utente_corrente());
begin
  if public.utente_corrente() is null then raise exception 'Serve essere entrati nell''app'; end if;
  return jsonb_build_object(
    'cose', coalesce((select jsonb_agg(to_jsonb(c) || jsonb_build_object('contatti', (select jsonb_build_object('nome', k.nome, 'categoria', k.categoria) from public.contatti k where k.id = c.contatto_id)))
      from (select * from public.cose_da_fare c where c.user_id = v and c.core is null and c.modello_id is null and c.progetto_id is null and c.testo like '%#%'
            order by c.creato_il desc limit 300) c), '[]'::jsonb),
    'azioni', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'user_id', a.user_id, 'tipo_azione', a.tipo_azione, 'modalita', a.modalita, 'esito', a.esito, 'inizio', a.inizio,
        'fine', a.fine, 'completata', a.completata, 'note', a.note, 'punti', a.punti, 'riflessione', a.riflessione, 'contatto_id', a.contatto_id, 'categoria', a.categoria,
        'data_scelta', a.data_scelta, 'contatti', (select jsonb_build_object('nome', k.nome, 'categoria', k.categoria) from public.contatti k where k.id = a.contatto_id)))
      from (select * from public.azioni a where a.user_id = v and (a.note like '%#%' or a.punti::text like '%#%' or a.riflessione::text like '%#%')
            order by a.inizio desc nulls last limit 300) a), '[]'::jsonb),
    'spazi', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'tipo', s.tipo, 'nome', s.nome, 'inizio', s.inizio, 'durata', s.durata, 'punti', s.punti))
      from (select * from public.spazi s where s.user_id = v and (s.nome like '%#%' or s.punti::text like '%#%') order by s.inizio desc limit 300) s), '[]'::jsonb),
    'contatti', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'nome', k.nome, 'categoria', k.categoria, 'note', k.note))
      from (select * from public.contatti k where k.user_id = v and k.eliminato_il is null and k.note like '%#%' order by k.aggiornato_il desc nulls last limit 300) k), '[]'::jsonb),
    'coach', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'contatto_id', n.contatto_id, 'testo', n.testo, 'scritta_il', n.scritta_il,
        'contatti', (select jsonb_build_object('nome', k.nome, 'categoria', k.categoria) from public.contatti k where k.id = n.contatto_id)))
      from (select * from public.coach_note n where n.user_id = v and n.testo like '%#%' order by n.scritta_il desc nulls last limit 300) n), '[]'::jsonb),
    'sharing', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'contatto_id', d.contatto_id, 'note', d.note, 'condivisa_il', d.condivisa_il,
        'contatti', (select jsonb_build_object('nome', k.nome, 'categoria', k.categoria) from public.contatti k where k.id = d.contatto_id)))
      from (select * from public.condivisioni d where d.user_id = v and d.note like '%#%' order by d.condivisa_il desc nulls last limit 300) d), '[]'::jsonb),
    'libri', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'data', g.data, 'libro', g.libro, 'note_libro', g.note_libro))
      from (select * from public.check_giorno g where g.user_id = v and g.note_libro like '%#%' order by g.data desc limit 300) g), '[]'::jsonb),
    'modelli', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'testo', m.testo, 'modello_id', m.modello_id, 'modello', (select o.titolo from public.modelli o where o.id = m.modello_id)))
      from (select * from public.modello_giorno m where m.user_id = v and m.testo like '%#%' order by m.creato_il desc limit 300) m), '[]'::jsonb)
  );
end $$;
revoke execute on function public.tag_di(uuid) from public, anon;
grant execute on function public.tag_di(uuid) to authenticated;
comment on function public.tag_di(uuid) is 'Pagine 226: le righe con un # nei testi liberi della persona guardata, per la sezione Tag di MB Plan, in una lettura sola (security invoker).';
