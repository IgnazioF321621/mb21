-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 210 (Ignazio 29/11/2026, modello Woday: calendario e promemoria collegati): `calendario_righe` porta anche le cose da fare del giorno
-- con un'ora e non ancora fatte (chiave `cose`), così entrano nel Calendario Apple con il loro avviso e una cosa «alle 15:00» suona.
-- MODIFICA di una funzione esistente: SOLO CON L'«OK» DI IGNAZIO. Il corpo è quello di adesso (letto dal database il 29/11, uguale a
-- 20261101211000) con un solo cambio: la chiave `cose` in fondo. Le chiavi di prima restano uguali, quindi la funzione online di adesso continua a
-- funzionare anche prima di essere ripubblicata. Si applica al rilascio, prima di ripubblicare la funzione Edge `calendario`. Permessi come prima.
-- Per tornare indietro: rimettere il corpo di 20261101211000 (senza `cose`).
-- Progetto: exwgjlhbhlgebkgxtanq (mb21). Si applica con `supabase db push`.
-- ═══════════════════════════════════════════════════════════
create or replace function public.calendario_righe(p_token text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  u uuid;
  da timestamptz := now() - interval '30 days';
  a timestamptz := now() + interval '366 days';
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return null; end if;
  select id into u from public.utenti where calendario_token = p_token and accesso_attivo and eliminato_il is null
     and public.abbonamento_attivo(id);   -- nota 033: scaduto = come un segreto spento
  if u is null then return null; end if;
  return jsonb_build_object(
    'azioni', (select coalesce(jsonb_agg(x.j order by x.inizio), '[]'::jsonb) from (
        select az.inizio, jsonb_build_object('id', az.id, 'contatto_id', az.contatto_id, 'tipo_azione', az.tipo_azione, 'modalita', az.modalita, 'esito', az.esito,
          'inizio', az.inizio, 'fine', az.fine, 'data_scelta', az.data_scelta, 'ospite', az.ospite, 'note', az.note, 'luogo', az.luogo, 'contatti', jsonb_build_object('nome', c.nome)) as j
          from public.azioni az left join public.contatti c on c.id = az.contatto_id
         where az.user_id = u and az.tipo_azione <> 'Contatto' and az.inizio >= da
         order by az.inizio limit 2000) x),
    'telefonate', (select coalesce(jsonb_agg(x.j order by x.inizio), '[]'::jsonb) from (
        select az.inizio, jsonb_build_object('id', az.id, 'contatto_id', az.contatto_id, 'tipo_azione', az.tipo_azione, 'modalita', az.modalita, 'esito', az.esito,
          'inizio', az.inizio, 'fine', az.fine, 'data_scelta', az.data_scelta, 'ospite', az.ospite, 'note', az.note, 'luogo', az.luogo, 'contatti', jsonb_build_object('nome', c.nome)) as j
          from public.azioni az left join public.contatti c on c.id = az.contatto_id
         where az.user_id = u and az.tipo_azione = 'Contatto' and az.data_scelta is null and az.completata = false and az.inizio >= da
           and not exists (select 1 from public.vendite v where v.azione_riordino_id = az.id)   -- mai i Riordini (li crea l'app)
         order by az.inizio limit 2000) x),
    'coda', (select coalesce(jsonb_agg(x.j order by x.data_scelta), '[]'::jsonb) from (
        select az.data_scelta, jsonb_build_object('id', az.id, 'contatto_id', az.contatto_id, 'tipo_azione', az.tipo_azione, 'modalita', az.modalita, 'esito', az.esito,
          'inizio', az.inizio, 'fine', az.fine, 'data_scelta', az.data_scelta, 'ospite', az.ospite, 'note', az.note, 'luogo', az.luogo, 'contatti', jsonb_build_object('nome', c.nome)) as j
          from public.azioni az left join public.contatti c on c.id = az.contatto_id
         where az.user_id = u and az.tipo_azione = 'Contatto' and az.esito in ('PM Fissato', 'Appuntamento') and az.data_scelta >= da
         order by az.data_scelta limit 2000) x),
    'spazi', (select coalesce(jsonb_agg(x.j order by x.inizio), '[]'::jsonb) from (
        select s.inizio, jsonb_build_object('id', s.id, 'tipo', s.tipo, 'inizio', s.inizio, 'durata', s.durata, 'nome', s.nome, 'luogo', s.luogo) as j
          from public.spazi s where s.user_id = u and s.tipo in ('Team', 'LOS', 'SdS/OPEN', 'Telefonate') and s.inizio >= da   -- nota 168: anche la sessione di telefonate
         order by s.inizio limit 2000) x),
    'ricevuti', (select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb) from public.impegni_ricevuti_di(u, da, a) r),
    -- nota 210: le cose da fare del giorno con l'ora, non fatte (il promemoria lo dà il calendario)
    'cose', (select coalesce(jsonb_agg(x.j order by x.giorno, x.ora), '[]'::jsonb) from (
        select k.giorno, k.ora, jsonb_build_object('id', k.id, 'testo', k.testo, 'giorno', k.giorno, 'ora', to_char(k.ora, 'HH24:MI'), 'durata', k.durata,
          'contatti', case when c.id is null then null else jsonb_build_object('nome', c.nome) end) as j
          from public.cose_da_fare k left join public.contatti c on c.id = k.contatto_id
         where k.user_id = u and k.scala = 'giorno' and k.ora is not null and k.fatto_il is null and k.giorno >= (da at time zone 'Europe/Rome')::date
         order by k.giorno, k.ora limit 2000) x)
  );
end $$;
revoke execute on function public.calendario_righe(text) from public, anon, authenticated;
grant execute on function public.calendario_righe(text) to service_role;
comment on function public.calendario_righe(text) is 'Note Pagine 013/017 + Fondamenta 033: tutto il calendario .ics di un utente in una chiamata sola (solo service_role); null se scaduto; nota 168: anche gli spazi Telefonate; nota 210: anche le cose da fare con l''ora';
