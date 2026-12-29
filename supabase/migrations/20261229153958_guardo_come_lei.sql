-- ═══════════════════════════════════════════════════════════
-- Vedere l'app come la vede un'altra persona (Ignazio 29/12/2026: «quando seleziono una persona è come se guardassi dal suo device»).
-- SOLO AGGIUNTE: due regole di accesso per l'Admin e due funzioni di sola lettura. Le regole e le funzioni di oggi restano uguali: per i partner non cambia niente.
--  · tecnica_settimana: l'Admin legge anche quella degli altri (la risposta resta solo di chi la dà).
--  · promozione_mese: l'Admin legge e salva a nome di chi guarda, come già per gli obiettivi e le vendite.
--  · segni_di: quello che una persona ha già smarcato oggi. Si legge soltanto.
--  · impegni_ricevuti_per: gli impegni ricevuti da chi si guarda (impegni_ricevuti dà sempre quelli di chi è entrato).
-- PRIMA questa migrazione, POI l'app.
-- Per tornare indietro: drop policy "tecnica_settimana_admin_legge" on public.tecnica_settimana; drop policy "promozione_mese_admin" on public.promozione_mese;
--   drop function public.segni_di(uuid); drop function public.impegni_ricevuti_per(uuid, timestamptz, timestamptz);
-- ═══════════════════════════════════════════════════════════

create policy "tecnica_settimana_admin_legge" on public.tecnica_settimana for select to authenticated using (public.is_admin());
create policy "promozione_mese_admin" on public.promozione_mese for all to authenticated using (public.is_admin()) with check (public.is_admin());

create function public.segni_di(p_utente uuid)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select case when public._guardo_ok(p_utente) then
    coalesce((select jsonb_agg(jsonb_build_object('chiave', s.chiave, 'giorno', s.giorno, 'valore', s.valore) order by s.chiave)
                from public.segni s where s.user_id = p_utente and s.giorno >= (now() at time zone 'Europe/Rome')::date), '[]'::jsonb) end;
$$;
revoke execute on function public.segni_di(uuid) from public, anon;
grant execute on function public.segni_di(uuid) to authenticated, service_role;

create function public.impegni_ricevuti_per(p_utente uuid, p_da timestamptz, p_a timestamptz)
returns table (origine text, id uuid, inizio timestamptz, fine timestamptz, titolo text, tipo text, da_utente uuid, da_nome text, link text, luogo text, punti jsonb,
               punti_condivisi boolean, visto_il timestamptz, risposta text)
language sql stable security definer set search_path to 'public' as $$
  select * from public.impegni_ricevuti_di(p_utente, p_da, p_a) where public._guardo_ok(p_utente);
$$;
revoke execute on function public.impegni_ricevuti_per(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.impegni_ricevuti_per(uuid, timestamptz, timestamptz) to authenticated, service_role;
