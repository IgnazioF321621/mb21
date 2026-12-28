-- ═══════════════════════════════════════════════════════════
-- Piano vendite 2027, primi punti (Ignazio 28/12/2026: «ok procedi» sul disegno): l'obiettivo del mese sulle vendite e i 5 clienti della settimana.
-- SOLO AGGIUNTE: un campo facoltativo, una tabella e una funzione nuove. Niente di quello che c'è già cambia.
--   obiettivi_settimana.rimasti_mese  quanti euro vuole che gli restino in un mese (dopo gli sconti). Vuoto = nessun obiettivo scritto. Si scrive da Oggi.
--   clienti_da_parte                  le persone tolte dalla proposta: `fino` = da quel giorno tornano; vuoto = finché non le rimette lui.
--   clienti_settimana()               chi proporre, in ordine, con il motivo. Legge e basta, con i permessi di chi chiama. Le parole le mette l'app.
-- Per tornare indietro: drop function public.clienti_settimana(uuid); drop table public.clienti_da_parte; alter table public.obiettivi_settimana drop column rimasti_mese;
-- ═══════════════════════════════════════════════════════════

alter table public.obiettivi_settimana add column rimasti_mese integer check (rimasti_mese between 1 and 100000);
comment on column public.obiettivi_settimana.rimasti_mese is 'Euro che vuole gli restino in un mese dalle sue vendite, tolti gli sconti (28/12/2026). Vuoto = non scritto.';

create table public.clienti_da_parte (
  user_id     uuid not null references public.utenti(id) on delete cascade,
  contatto_id uuid not null references public.contatti(id) on delete cascade,
  fino        date,
  creato_il   timestamptz not null default now(),
  primary key (user_id, contatto_id)
);
create index clienti_da_parte_contatto on public.clienti_da_parte (contatto_id);
comment on table public.clienti_da_parte is 'Clienti della settimana (Oggi): chi non va proposto fino a un giorno, o finché non lo rimette lui (28/12/2026).';
alter table public.clienti_da_parte enable row level security;
create policy "clienti_da_parte_own" on public.clienti_da_parte
  for all to authenticated using (user_id = public.utente_corrente() or public.is_admin())
  with check (user_id = public.utente_corrente() or public.is_admin());
revoke all on public.clienti_da_parte from public, anon;
grant select, insert, update, delete on public.clienti_da_parte to authenticated, service_role;

create function public.clienti_settimana(p_utente uuid default null)
returns jsonb
language plpgsql
stable
set search_path to 'public'
as $$
declare
  io   uuid := public.utente_corrente();
  v    uuid := coalesce(p_utente, public.utente_corrente());
  oggi date := (now() at time zone 'Europe/Rome')::date;
  voci jsonb;
  via  jsonb;
begin
  if io is null then raise exception 'Serve essere entrati nell''app'; end if;
  if v <> io and not public.is_admin() then raise exception 'Non puoi guardare i dati di un altro'; end if;
  if not exists (select 1 from public.obiettivi_settimana where user_id = v) then return null; end if;

  with persone as (   -- mai Archiviati, eliminati, Partner né ex: i clienti, e per l'ultimo motivo chi non lo è ancora
    select c.id, c.nome, c.area, c.rientro_il, coalesce(c.categoria, '') = 'Cliente' as cliente,
           coalesce(c.quello_che_so->>'delicato', '') = 'true' as delicato
      from public.contatti c
     where c.user_id = v and c.eliminato_il is null and coalesce(c.categoria, '') in ('Cliente', 'Prospect', 'Referral', '')
  ), az as (   -- quello che è successo davvero, col suo giorno: niente tentativi a vuoto, niente rimandati, niente cose ancora da fare
    select z.contatto_id, z.tipo_azione, z.esito, z.inizio, coalesce(case when z.tipo_azione = 'Contatto' then z.esito_il end, (z.inizio at time zone 'Europe/Rome')::date) as g
      from public.azioni z join persone p on p.id = z.contatto_id
     where z.user_id = v and z.tipo_azione in ('Contatto', 'Appuntamento', 'Consulenza PRD', 'Piano Marketing') and z.esito is not null
       and z.esito not in ('No Risposta', 'Telefono spento', 'Rimandato', 'No Show', 'Mai contattato o 2+ anni', 'Mai Contattato')
       and not (z.esito = 'Riordino' and z.completata is not true)
  ), ultima as (
    select distinct on (contatto_id) contatto_id, g, esito from az where g <= oggi order by contatto_id, g desc, inizio desc
  ), ve as (
    select w.contatto_id, w.data, w.brand, w.riordino, w.prodotto, case when w.consegna is null then w.data else w.ordinata_il end as avuto,   -- vuoto = ancora da consegnare
           row_number() over (partition by w.contatto_id, coalesce(w.brand, w.id::text) order by w.data desc, w.creato_il desc) as n
      from public.vendite w join persone p on p.id = w.contatto_id where w.user_id = v
  ), vendite_di as (
    select contatto_id, max(data) as ultima, count(distinct brand) as linee, max(brand) as linea from ve group by 1
  ), libere as (
    select p.*, u.g as sentito, u.esito as ultimo_esito, d.linee, d.linea, d.ultima as comprato, greatest(u.g, d.ultima) as visto
      from persone p left join ultima u on u.contatto_id = p.id left join vendite_di d on d.contatto_id = p.id
     where not exists (select 1 from public.clienti_da_parte t where t.user_id = v and t.contatto_id = p.id and (t.fino is null or t.fino > oggi))
       -- un «no» degli ultimi 90 giorni
       and not exists (select 1 from az a where a.contatto_id = p.id and a.esito in ('No Interesse', 'No Vendita', 'No BuonFine') and a.g between oggi - 90 and oggi)
       -- un richiamo già fissato: «Richiamare» con la sua data, o qualcosa in Agenda. Le telefonate di riordino create da sole e le consegne non lo sono
       and not (coalesce(u.esito, '') = 'Richiamare' and coalesce(p.rientro_il > oggi, false))
       and not exists (select 1 from public.azioni z where z.user_id = v and z.contatto_id = p.id and z.completata is not true and z.esito is null
                         and z.tipo_azione in ('Contatto', 'Appuntamento', 'Consulenza PRD', 'Piano Marketing') and (z.inizio at time zone 'Europe/Rome')::date >= oggi
                         and not exists (select 1 from public.vendite w where w.contatto_id = p.id and z.id in (w.azione_riordino_id, w.azione_consegna_id)))
  ), motivi as (
    -- 1 · riordino entro 30 giorni o scaduto (da non più di 90): vale l'ultima vendita di ogni linea; non se vi siete sentiti nelle ultime due settimane
    select l.id, 1 as ordine, 'riordino' as motivo, x.riordino as giorno, x.prodotto as cosa, x.riordino - oggi as peso
      from libere l join ve x on x.contatto_id = l.id and x.n = 1
     where l.cliente and not l.delicato and x.riordino between oggi - 90 and oggi + 30 and coalesce(l.sentito < oggi - 14, true)
    union all
    -- 2 · «Come ti trovi?» da 3 a 4 settimane e mezzo dopo aver avuto il prodotto, se da allora non vi siete già risentiti
    select l.id, 2, 'comeva', x.avuto, x.prodotto, x.avuto - oggi
      from libere l join ve x on x.contatto_id = l.id
     where l.cliente and x.avuto between oggi - 31 and oggi - 21 and coalesce(l.sentito < x.avuto + 14, true)
    union all
    -- 3 · una linea sola: possibile un secondo prodotto. 4 · non vi sentite da oltre 90 giorni. Davanti chi non si sente da più tempo
    select l.id, 3, 'linea', null, l.linea, coalesce(l.visto - oggi, -100000)
      from libere l where l.cliente and not l.delicato and l.linee = 1 and coalesce(l.visto < oggi - 30, true)
    union all
    select l.id, 4, 'silenzio', l.visto, null, coalesce(l.visto - oggi, -100000)
      from libere l where l.cliente and coalesce(l.visto < oggi - 90, true)
    union all
    -- 5 · non ancora cliente: gli interessano i prodotti (dalla scheda), o ha detto no al Piano e da allora non un altro no
    select l.id, 5, 'interesse', null, l.area, coalesce(l.visto - oggi, -100000)
      from libere l where not l.cliente and not l.delicato and l.area is not null and l.area not like 'Attività%' and coalesce(l.visto < oggi - 30, true)
    union all
    select l.id, 6, 'nopiano', l.sentito, null, oggi - l.sentito
      from libere l where not l.cliente and not l.delicato and l.ultimo_esito = 'No BuonFine'
  ), una as (
    select distinct on (id) * from motivi order by id, ordine, peso
  ), prime as (
    select u.*, l.nome from una u join libere l on l.id = u.id order by u.ordine, u.peso, l.nome, u.id limit 5
  )
  select coalesce(jsonb_agg(jsonb_build_object('contatto_id', id, 'nome', nome, 'motivo', motivo, 'giorno', giorno, 'cosa', cosa) order by ordine, peso, nome, id), '[]'::jsonb) into voci from prime;

  select coalesce(jsonb_agg(jsonb_build_object('contatto_id', c.id, 'nome', c.nome, 'fino', t.fino) order by t.creato_il desc), '[]'::jsonb) into via
    from public.clienti_da_parte t join public.contatti c on c.id = t.contatto_id
   where t.user_id = v and (t.fino is null or t.fino > oggi) and c.eliminato_il is null and coalesce(c.categoria, '') <> 'Archiviato';
  return jsonb_build_object('voci', voci, 'da_parte', via);
end $$;
revoke execute on function public.clienti_settimana(uuid) from public, anon;
grant execute on function public.clienti_settimana(uuid) to authenticated, service_role;
