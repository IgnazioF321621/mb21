-- ═══════════════════════════════════════════════════════════
-- «La rotta 2027» in Oggi (Ignazio 28/12/2026: «ok procedi» sul disegno): gli obiettivi della settimana e una lettura unica per settimana e scadenze.
-- SOLO AGGIUNTE: una tabella e una funzione nuove. Nessuna tabella, regola, funzione o trigger che c'è già cambia (apri_oggi resta com'è).
--   obiettivi_settimana  una riga per persona, i quattro numeri che si cambiano da Oggi. Chi non ha la riga vede Oggi com'era.
--   rotta_settimana      settimana (lunedì-domenica, ora di Roma), data del file Amway, nuovi iscritti e rinnovi. Con `p_giorno` di una settimana passata
--                        i conti sono quelli di allora. Gira con i permessi di chi chiama: ognuno i suoi numeri, l'Admin quelli della persona scelta.
-- PRIMA questa migrazione, POI l'app. Per tornare indietro: drop function public.rotta_settimana(uuid, date); drop table public.obiettivi_settimana;
-- ═══════════════════════════════════════════════════════════

create table public.obiettivi_settimana (
  user_id       uuid primary key references public.utenti(id) on delete cascade,
  contatti      smallint not null default 15 check (contatti between 1 and 200),
  piani         smallint not null default 2  check (piani between 1 and 50),
  colloqui      smallint not null default 3  check (colloqui between 1 and 50),
  clienti       smallint not null default 5  check (clienti between 1 and 100),
  aggiornato_il timestamptz not null default now()
);
comment on table public.obiettivi_settimana is 'Gli obiettivi della settimana in Oggi (28/12/2026). Senza la riga, Oggi mostra «Ultimi 7 giorni».';
alter table public.obiettivi_settimana enable row level security;
create policy "obiettivi_settimana_own" on public.obiettivi_settimana
  for all to authenticated using (user_id = public.utente_corrente() or public.is_admin())
  with check (user_id = public.utente_corrente() or public.is_admin());
revoke all on public.obiettivi_settimana from public, anon;
grant select, insert, update, delete on public.obiettivi_settimana to authenticated, service_role;

create function public.rotta_settimana(p_utente uuid default null, p_giorno date default null)
returns jsonb
language plpgsql
stable
set search_path to 'public'
as $$
declare
  io     uuid := public.utente_corrente();
  v      uuid := coalesce(p_utente, public.utente_corrente());
  oggi   date := (now() at time zone 'Europe/Rome')::date;
  giorno date := least(coalesce(p_giorno, (now() at time zone 'Europe/Rome')::date), (now() at time zone 'Europe/Rome')::date);
  lun    date;
  dom    date;
  pid    text;
  ob     public.obiettivi_settimana;
  conti  jsonb;
  filea  jsonb;
  nuovi  jsonb := '[]'::jsonb;
  rinn   jsonb := '[]'::jsonb;
  ramo   text[];
  avvii  jsonb;
  st_da  date;   -- la stagione dei rinnovi: 1 novembre - 31 gennaio
  st_a   date;
begin
  if io is null then raise exception 'Serve essere entrati nell''app'; end if;
  if v <> io and not public.is_admin() then raise exception 'Non puoi guardare i dati di un altro'; end if;   -- mai zeri falsi
  select * into ob from public.obiettivi_settimana where user_id = v;
  if not found then return jsonb_build_object('obiettivi', null); end if;
  lun := date_trunc('week', giorno)::date;
  dom := lun + 6;
  select partner_id into pid from public.utenti where id = v;

  -- ── La settimana. Un Contatto vale nel giorno di `esito_il`, il resto nel giorno dell'incontro; mai nel futuro. Ogni azione sta in una riga sola ──
  with a as (
    select z.*, case when z.tipo_azione = 'Contatto' then z.esito_il else (z.inizio at time zone 'Europe/Rome')::date end as g
      from public.azioni z
     where z.user_id = v and z.esito is not null and z.tipo_azione in ('Contatto', 'Appuntamento', 'Consulenza PRD')
  ), s as (
    select * from a where g between lun and least(dom, oggi) and esito not in ('Rimandato', 'No Show')
  )
  select jsonb_build_object(
    'contatti', count(*) filter (where tipo_azione = 'Contatto' and coalesce(categoria, '') not in ('Partner', 'Cliente')),
    'risposto', count(*) filter (where tipo_azione = 'Contatto' and coalesce(categoria, '') not in ('Partner', 'Cliente') and esito not in ('No Risposta', 'Telefono spento')),
    'piani',    (select coalesce(sum(p.pm), 0) from public.azioni_conti p where p.user_id = v and p.giorno between lun and dom),   -- la regola di sempre
    'colloqui', count(distinct coalesce(contatto_id::text, id::text)) filter (where tipo_azione = 'Appuntamento' and categoria = 'Partner'
                  and coalesce(modalita, '') <> 'Meeting/Evento' and esito <> 'c/Upline' and not coalesce('c/Upline' = any(su_cosa), false)),
    'clienti',  count(distinct coalesce(contatto_id::text, id::text)) filter (where categoria = 'Cliente'
                  and tipo_azione in ('Contatto', 'Consulenza PRD') and esito not in ('No Risposta', 'Telefono spento'))
  ) into conti from s;

  -- ── Il file Amway del mese: il giorno in cui è stato caricato. Null = non c'è ancora ──
  select jsonb_build_object('mese', w.mese, 'il', (w.aggiornato_il at time zone 'Europe/Rome')::date) into filea
    from public.volumi_mese w where w.partner_id = pid and w.mese = to_char(giorno, 'YYYYMM')::integer;

  -- ── Da seguire: solo chi sta sotto la persona che si guarda (con i passi nel ramo), mai lei stessa ──
  -- La scheda è la prima non archiviata con quel codice Amway; un contatto segnato su un'altra scheda della stessa persona vale lo stesso.
  -- Chi ha solo schede archiviate resta fuori; chi non ha nessuna scheda si vede (nella Mappa)
  with recursive giu as (
    select q.partner_id, 1 as passo from public.squadra q where q.sponsor_id = pid
    union
    select q.partner_id, g.passo + 1 from public.squadra q join giu g on q.sponsor_id = g.partner_id where g.passo < 20
  )
  select array_agg(distinct partner_id) into ramo from giu where partner_id <> pid;

  if exists (select 1 from public.squadra q where q.partner_id = any(ramo) and q.data_ingresso between giorno - 30 and giorno) then
    avvii := public.avvio_del_ramo();   -- la scheda che vale e i passi: la regola di «Partner da avviare»
    with schede as (
      select c.id, c.codice_amway, c.telefono, c.creato_il, coalesce(c.categoria, '') <> 'Archiviato' and c.eliminato_il is null as viva,
             (select max(case when z.tipo_azione = 'Contatto' then z.esito_il else (z.inizio at time zone 'Europe/Rome')::date end)
                from public.azioni z where z.contatto_id = c.id and z.user_id = v and z.esito is not null and z.esito not in ('Rimandato', 'No Show')) as sentito
        from public.contatti c where c.user_id = v and c.codice_amway = any(ramo)
    )
    select coalesce(jsonb_agg(jsonb_build_object('partner_id', q.partner_id, 'nome', q.nome, 'ingresso', q.data_ingresso, 'giorni', giorno - q.data_ingresso,
             'contatto_id', k.id, 'telefono', k.telefono, 'sentito_il', k.sentito,
             'ordine', coalesce((r.x->>'onb_ordine')::boolean, false) or exists (select 1 from public.volumi_mese w where w.partner_id = q.partner_id and w.vpp > 0),
             'lista',  coalesce((r.x->>'onb_lista_start')::boolean, false),
             'piano',  coalesce((r.x->>'onb_primo_pm')::boolean, false) or coalesce((r.x->'sa'->>'onb_primo_pm')::boolean, false),
             'secondo', (select w.vpp > 0 from public.volumi_mese w where w.partner_id = q.partner_id
                          and w.mese = to_char(q.data_ingresso + interval '1 month', 'YYYYMM')::integer)   -- null = il file di quel mese non c'è ancora
           ) order by q.data_ingresso, q.nome), '[]'::jsonb) into nuovi
      from public.squadra q
      left join lateral (select x from jsonb_array_elements(avvii) x where x->>'partner_id' = q.partner_id limit 1) r on true
      left join lateral (select (array_agg(c.id order by c.creato_il, c.id) filter (where c.viva))[1] as id, (array_agg(c.telefono order by c.creato_il, c.id) filter (where c.viva))[1] as telefono,
                                max(c.sentito) as sentito, count(*) as schede from schede c where c.codice_amway = q.partner_id) k on true
     where q.partner_id = any(ramo) and q.data_ingresso between giorno - 30 and giorno
       and (k.id is not null or k.schede = 0) and r.x->>'avvio_concluso_il' is null and r.x->>'avvio_in_pausa_dal' is null;
  end if;

  if extract(month from giorno) in (11, 12, 1) then
    st_da := make_date(extract(year from giorno)::integer - case when extract(month from giorno) = 1 then 1 else 0 end, 11, 1);
    st_a  := (st_da + interval '3 months')::date - 1;
    with schede as (
      select c.id, c.codice_amway, c.telefono, c.creato_il, coalesce(c.categoria, '') <> 'Archiviato' and c.eliminato_il is null as viva,
             (select max(case when z.tipo_azione = 'Contatto' then z.esito_il else (z.inizio at time zone 'Europe/Rome')::date end)
                from public.azioni z where z.contatto_id = c.id and z.user_id = v and z.esito is not null and z.esito not in ('Rimandato', 'No Show')) as sentito
        from public.contatti c where c.user_id = v and c.codice_amway = any(ramo)
    )
    select coalesce(jsonb_agg(jsonb_build_object('partner_id', q.partner_id, 'nome', q.nome, 'scade', q.data_rinnovo, 'giorni', q.data_rinnovo - giorno,
             'file', (q.aggiornato_il at time zone 'Europe/Rome')::date, 'ordinato', o.si, 'contatto_id', k.id, 'telefono', k.telefono, 'sentito_il', k.sentito)
             order by o.si desc, q.data_rinnovo, q.nome), '[]'::jsonb) into rinn
      from public.squadra q
      cross join lateral (select exists (select 1 from public.volumi_mese w where w.partner_id = q.partner_id and w.vpp > 0
                            and w.mese between extract(year from q.data_rinnovo - 31)::integer * 100 + 1 and extract(year from q.data_rinnovo - 31)::integer * 100 + 12) as si) o
      left join lateral (select (array_agg(c.id order by c.creato_il, c.id) filter (where c.viva))[1] as id, (array_agg(c.telefono order by c.creato_il, c.id) filter (where c.viva))[1] as telefono,
                                max(c.sentito) as sentito, count(*) as schede from schede c where c.codice_amway = q.partner_id) k on true
     where q.partner_id = any(ramo) and q.data_rinnovo between st_da and st_a and (k.id is not null or k.schede = 0);
  end if;

  return jsonb_build_object('obiettivi', jsonb_build_object('contatti', ob.contatti, 'piani', ob.piani, 'colloqui', ob.colloqui, 'clienti', ob.clienti),
    'da', lun, 'a', dom, 'giorno', giorno, 'conti', conti, 'file', filea, 'nuovi', nuovi, 'rinnovi', rinn);
end $$;
revoke execute on function public.rotta_settimana(uuid, date) from public, anon;
grant execute on function public.rotta_settimana(uuid, date) to authenticated, service_role;

-- All'inizio la vede solo l'Admin: i suoi quattro obiettivi (Ignazio 28/12/2026). Gli altri non hanno la riga e Oggi resta com'era.
insert into public.obiettivi_settimana (user_id, contatti, piani, colloqui, clienti)
  select id, 15, 2, 3, 5 from public.utenti where ruolo = 'Admin' on conflict (user_id) do nothing;
