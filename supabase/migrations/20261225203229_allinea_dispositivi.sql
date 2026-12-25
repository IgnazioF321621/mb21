-- ═══════════════════════════════════════════════════════════
-- Allineare i dispositivi (Ignazio 25/12/2026: «se faccio un'azione o smarco qualcosa su un device, deve risultare anche sull'altro»).
-- SOLO AGGIUNTE: una tabella nuova e una funzione nuova. Nessuna tabella, regola, funzione o trigger che c'è già cambia.
-- `segni`: quello che si smarca («Più tardi», «Ignora», compleanno già scritto, «Carica altri 5», «Ho capito») e che prima restava solo sul dispositivo usato.
--   Solo codici, mai nomi. `valore` null = tolto (la freccia «indietro»). Una riga per chiave: il giorno dopo la stessa riga si riscrive.
-- `allinea()`: UNA richiesta che manda i segni nuovi, riporta quelli validi e dice se nel database è cambiato qualcosa (`impronta`) e su quali nomi (`cambiati`).
--   L'impronta usa xmin, il numero che Postgres mette già da solo su ogni riga scritta: così non servono campi né trigger nelle tabelle vere.
-- La tabella si legge e si scrive SOLO da allinea(): per questo, al contrario del solito, non ha GRANT per authenticated (RLS accesa, nessuna regola).
-- PRIMA questa migrazione, POI l'app (senza la funzione l'app nuova funziona come quella di prima, ogni dispositivo per conto suo).
-- Per tornare indietro: drop function public.allinea(uuid, bigint, jsonb); drop table public.segni;
-- ═══════════════════════════════════════════════════════════

create table public.segni (
  user_id uuid not null references public.utenti(id) on delete cascade,
  chiave  text not null check (length(chiave) between 1 and 200),
  giorno  date not null,
  valore  jsonb check (valore is null or length(valore::text) <= 200),
  quando  timestamptz not null default now(),
  primary key (user_id, chiave)
);
comment on table public.segni is 'Quello che si smarca su un dispositivo e deve valere anche sugli altri (25/12/2026). Solo codici, mai nomi. Si usa solo con allinea().';
alter table public.segni enable row level security;
revoke all on public.segni from public, anon, authenticated;
grant select, insert, update, delete on public.segni to service_role;

create function public.allinea(p_di uuid default null, p_da bigint default null, p_segni jsonb default '[]'::jsonb)
returns jsonb language plpgsql volatile security definer set search_path to 'public' as $$
declare
  io   uuid := public.utente_corrente();
  di   uuid;
  oggi date := (now() at time zone 'Europe/Rome')::date;
  fin  bigint;
  imp  text;
  cam  jsonb;
begin
  if io is null then raise exception 'Serve essere entrati nell''app'; end if;
  di := coalesce(p_di, io);
  if di <> io and not public.is_admin() then raise exception 'Non puoi guardare i dati di un altro'; end if;

  if jsonb_typeof(p_segni) = 'array' and jsonb_array_length(p_segni) > 0 then
    insert into public.segni as s (user_id, chiave, giorno, valore, quando)
    select distinct on (x.chiave) io, x.chiave, x.giorno, x.valore, least(x.quando, now())
      from jsonb_to_recordset(p_segni) as x(chiave text, giorno date, valore jsonb, quando timestamptz)
     where x.chiave is not null and x.giorno is not null and x.quando is not null
       and length(x.chiave) between 1 and 200 and (x.valore is null or length(x.valore::text) <= 200)   -- un segno sbagliato non ferma gli altri
     order by x.chiave, x.quando desc
     limit 300
    on conflict (user_id, chiave) do update set giorno = excluded.giorno, valore = excluded.valore, quando = excluded.quando
      where excluded.quando >= s.quando;   -- vince l'ultimo tocco, anche se arriva dopo (dispositivo rimasto senza rete)
    delete from public.segni where user_id = io and giorno < oggi - 60;
  end if;

  -- da qui in poi, alla prossima volta, si guardano le righe scritte dopo questo punto
  fin := (pg_snapshot_xmin(pg_current_snapshot())::text::numeric % 4294967296)::bigint;
  select string_agg(q.t || ':' || q.n || ':' || q.x, ' ' order by q.t) into imp from (
              select 'azioni' t, count(*) n, coalesce(sum(xmin::text::bigint), 0) x from public.azioni where user_id = di
    union all select 'carte',      count(*), coalesce(sum(xmin::text::bigint), 0) from public.training_carte where user_id = di
    union all select 'check',      count(*), coalesce(sum(xmin::text::bigint), 0) from public.check_giorno where user_id = di
    union all select 'coach',      count(*), coalesce(sum(xmin::text::bigint), 0) from public.coach_note where user_id = di
    union all select 'contatti',   count(*), coalesce(sum(xmin::text::bigint), 0) from public.contatti where user_id = di
    union all select 'core',       count(*), coalesce(sum(xmin::text::bigint), 0) from public.core_mese where user_id = di
    union all select 'giorni',     count(*), coalesce(sum(xmin::text::bigint), 0) from public.training_giorni where user_id = di
    union all select 'inviti',     count(*), coalesce(sum(xmin::text::bigint), 0) from public.impegni_risposte where utente_id = di
    union all select 'libri',      count(*), coalesce(sum(xmin::text::bigint), 0) from public.libri_letti where user_id = di
    union all select 'non ora',    count(*), coalesce(sum(xmin::text::bigint), 0) from public.passi_non_ora where user_id = di
    union all select 'cose',       count(*), coalesce(sum(xmin::text::bigint), 0) from public.cose_da_fare where user_id = di
    union all select 'obiettivi',  count(*), coalesce(sum(xmin::text::bigint), 0) from public.obiettivi_mese where user_id = di
    union all select 'spazi',      count(*), coalesce(sum(xmin::text::bigint), 0) from public.spazi where user_id = di
    union all select 'tracce',     count(*), coalesce(sum(xmin::text::bigint), 0) from public.condivisioni where user_id = di
    union all select 'vendite',    count(*), coalesce(sum(xmin::text::bigint), 0) from public.vendite where user_id = di) q;
  if p_da is not null then   -- i nomi toccati da allora: la Lista rilegge solo quelli (51 = «tanti»: la rilegge intera)
    select coalesce(jsonb_agg(z.id), '[]'::jsonb) into cam from (
      select c.id from public.contatti c where c.user_id = di and c.xmin::text::bigint >= p_da
      union
      select a.contatto_id from public.azioni a where a.user_id = di and a.contatto_id is not null and a.xmin::text::bigint >= p_da
      limit 51) z;
  end if;

  return jsonb_build_object('impronta', imp, 'fino', fin, 'cambiati', cam,
    'segni', coalesce((select jsonb_agg(jsonb_build_object('chiave', s.chiave, 'giorno', s.giorno, 'valore', s.valore, 'quando', s.quando))
                         from public.segni s where s.user_id = io and (s.giorno >= oggi or s.chiave like 'risposta|%')), '[]'::jsonb));
end $$;
revoke execute on function public.allinea(uuid, bigint, jsonb) from public, anon;
grant execute on function public.allinea(uuid, bigint, jsonb) to authenticated, service_role;
