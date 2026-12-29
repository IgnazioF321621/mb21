-- Prova: togliere la data di riordino o di consegna con l'azione ancora aperta (migrazione 20261229053829_togli_data_riordino.sql).
-- Tutto in una transazione ANNULLATA: il blocco finisce sempre con l'eccezione voluta «PROVA FINITA, tutto ok», e nessun dato resta.
-- Dentro c'è la copia della migrazione (se cambia, rifare la copia). Dopo la pubblicazione il primo passo («prima: 27000») dice «già corretta».
-- Provata il 29/12/2026 su un database locale con le stesse tabelle, funzioni e regole di accesso che usa qui; su quello vero al rilascio.
begin;
set local lock_timeout = '3s';
create temp table esiti (n serial, cosa text) on commit drop;
grant all on esiti to authenticated; grant usage on sequence esiti_n_seq to authenticated;

-- 1. com'era: il difetto si riproduce
do $$
declare u public.utenti; c uuid; v uuid; oggi date := (now() at time zone 'Europe/Rome')::date;
begin
  select * into u from public.utenti where auth_id is not null and ruolo <> 'Admin' order by id limit 1;
  insert into public.contatti (user_id, nome, categoria) values (u.id, 'ZZ Prova riordino', 'Cliente') returning id into c;
  insert into public.vendite (user_id, contatto_id, data, brand, prodotto, vp, sconto, riordino) values (u.id, c, oggi, 'eSpring', 'ZZ filtro', 10, 0, oggi + 60) returning id into v;
  begin
    update public.vendite set riordino = null where id = v;
    insert into esiti (cosa) values ('prima: già corretta');
  exception when triggered_data_change_violation then insert into esiti (cosa) values ('prima: 27000, difetto riprodotto');
  end;
end $$;

-- ↓ copia della migrazione
-- Togliere la data di riordino (o di consegna) a una vendita con la sua azione ancora aperta: il salvataggio falliva (Ignazio 29/12/2026, «sì» alla correzione).
-- Causa: mb21_vendita_agenda gira PRIMA del salvataggio e cancellava l'azione; il legame «on delete set null» toccava allora la stessa vendita che si
-- stava salvando, e Postgres rifiutava tutto (errore 27000). Succedeva anche mettendo la consegna a oggi o «subito».
-- MODIFICA di una funzione esistente: le due `delete` escono da mb21_vendita_agenda, che ora stacca soltanto il legame. Tutto il resto è identico.
-- AGGIUNTA: mb21_vendita_agenda_dopo, che gira DOPO il salvataggio e toglie l'azione staccata. Come prima, mai un'azione già completata.
-- Nessun dato esistente cambia. Per tornare indietro: `drop trigger mb21_vendita_agenda_dopo on public.vendite`, la sua funzione, e la funzione di 20261228213606.

create or replace function public.mb21_vendita_agenda()
 returns trigger
 language plpgsql
as $function$
declare
  oggi     date := (now() at time zone 'Europe/Rome')::date;
  cat      text;
  giorno   date;
  aperta   uuid;
begin
  select categoria into cat from public.contatti where id = new.contatto_id;

  -- telefonata di riordino (28/12/2026: non per un riordino previsto da più di 90 giorni, cioè una vendita vecchia registrata adesso)
  if tg_op = 'INSERT' or new.riordino is distinct from old.riordino then
    giorno := case when new.riordino is null then null else greatest(new.riordino - 10, oggi + 1) end;
    select id into aperta from public.azioni where id = new.azione_riordino_id and not coalesce(completata, false);
    if aperta is not null and giorno is null then
      new.azione_riordino_id := null;   -- la telefonata la toglie mb21_vendita_agenda_dopo
    elsif aperta is not null then
      update public.azioni set inizio = (giorno + time '10:00') at time zone 'Europe/Rome',
                               fine   = (giorno + time '10:05') at time zone 'Europe/Rome' where id = aperta;
    elsif giorno is not null and new.riordino >= oggi - 90 and not (tg_op = 'INSERT' and new.da_glide) then
      insert into public.azioni (user_id, contatto_id, categoria, tipo_azione, modalita, area, brand, inizio, fine, completata, note)
      values (new.user_id, new.contatto_id, cat, 'Contatto', 'Telefonata', 'Prodotti', new.brand,
              (giorno + time '10:00') at time zone 'Europe/Rome', (giorno + time '10:05') at time zone 'Europe/Rome',
              false, left('Riordino · ' || new.prodotto, 100))
      returning id into new.azione_riordino_id;
    end if;
  end if;

  -- promemoria di consegna
  if tg_op = 'INSERT' or new.consegna is distinct from old.consegna then
    giorno := case when new.consegna is null or new.consegna <= oggi then null else new.consegna end;
    select id into aperta from public.azioni where id = new.azione_consegna_id and not coalesce(completata, false);
    if aperta is not null and giorno is null then
      new.azione_consegna_id := null;   -- il promemoria lo toglie mb21_vendita_agenda_dopo
    elsif aperta is not null then
      update public.azioni set inizio = (giorno + time '10:00') at time zone 'Europe/Rome',
                               fine   = (giorno + time '10:30') at time zone 'Europe/Rome' where id = aperta;
    elsif giorno is not null and not (tg_op = 'INSERT' and new.da_glide) then
      insert into public.azioni (user_id, contatto_id, categoria, tipo_azione, modalita, area, brand, inizio, fine, completata, note)
      values (new.user_id, new.contatto_id, cat, 'Contatto', 'Presenza', 'Prodotti', new.brand,
              (giorno + time '10:00') at time zone 'Europe/Rome', (giorno + time '10:30') at time zone 'Europe/Rome',
              false, left('Consegna · ' || new.prodotto, 100))
      returning id into new.azione_consegna_id;
    end if;
  end if;

  -- brand o prodotto cambiati: le azioni ancora aperte li seguono (la data non si tocca: può averla spostata il partner)
  if tg_op = 'UPDATE' and (new.brand is distinct from old.brand or new.prodotto is distinct from old.prodotto) then
    update public.azioni set brand = new.brand, note = left('Riordino · ' || new.prodotto, 100)
      where id = new.azione_riordino_id and not coalesce(completata, false);
    update public.azioni set brand = new.brand, note = left('Consegna · ' || new.prodotto, 100)
      where id = new.azione_consegna_id and not coalesce(completata, false);
  end if;
  return new;
end $function$;

create or replace function public.mb21_vendita_agenda_dopo()
 returns trigger
 language plpgsql
as $function$
begin
  -- solo se in questo salvataggio è cambiata la data E l'azione è stata staccata (non quando l'azione è stata eliminata dall'Agenda)
  if new.riordino is distinct from old.riordino and new.azione_riordino_id is null then
    delete from public.azioni where id = old.azione_riordino_id and not coalesce(completata, false);
  end if;
  if new.consegna is distinct from old.consegna and new.azione_consegna_id is null then
    delete from public.azioni where id = old.azione_consegna_id and not coalesce(completata, false);
  end if;
  return null;
end $function$;

revoke execute on function public.mb21_vendita_agenda_dopo() from public, anon;

drop trigger if exists mb21_vendita_agenda_dopo on public.vendite;
create trigger mb21_vendita_agenda_dopo after update on public.vendite
  for each row execute function public.mb21_vendita_agenda_dopo();
-- ↑ fine migrazione

-- 2. com'è: nei panni di un partner, con le regole di accesso accese
do $$
declare
  u public.utenti; c uuid; v uuid; w uuid; a uuid; b uuid; x public.vendite; n int; altre int; altre2 int; r text;
  oggi date := (now() at time zone 'Europe/Rome')::date;
begin
  select * into u from public.utenti where auth_id is not null and ruolo <> 'Admin' order by id limit 1;
  select count(*) into altre from public.azioni;
  perform set_config('request.jwt.claim.sub', u.auth_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', u.auth_id, 'role', 'authenticated')::text, true);
  set local role authenticated;
  if public.utente_corrente() is distinct from u.id then raise exception 'non è il partner della prova'; end if;
  insert into public.contatti (user_id, nome, categoria) values (u.id, 'ZZ Prova riordino 2', 'Cliente') returning id into c;
  insert into public.vendite (user_id, contatto_id, data, brand, prodotto, vp, sconto, riordino, consegna)
    values (u.id, c, oggi, 'eSpring', 'ZZ filtro', 10, 0, oggi + 60, oggi + 20) returning id, azione_riordino_id, azione_consegna_id into v, a, b;
  if a is null or b is null then raise exception 'la vendita nuova non ha scritto le due azioni'; end if;
  insert into esiti (cosa) values ('vendita nuova: telefonata e promemoria');
  -- spostare la data sposta la stessa telefonata
  update public.vendite set riordino = oggi + 90 where id = v;
  select count(*) into n from public.azioni where id = a and (inizio at time zone 'Europe/Rome')::date = oggi + 80;
  if n <> 1 then raise exception 'spostare il riordino non sposta la telefonata'; end if;
  insert into esiti (cosa) values ('data spostata: telefonata spostata');
  -- togliere il riordino: salvata, via la telefonata, resta il promemoria
  update public.vendite set riordino = null, sconto = 3 where id = v;
  select * into x from public.vendite where id = v;
  if x.riordino is not null or x.sconto <> 3 or x.azione_riordino_id is not null or x.azione_consegna_id is distinct from b then raise exception 'riordino tolto: vendita sbagliata'; end if;
  if exists (select 1 from public.azioni where id = a) then raise exception 'la telefonata è rimasta'; end if;
  if not exists (select 1 from public.azioni where id = b) then raise exception 'il promemoria di consegna è sparito'; end if;
  insert into esiti (cosa) values ('riordino tolto: salvata, via solo la telefonata');
  -- rimetterlo ne crea una nuova; toglierli insieme li leva tutti e due, anche cambiando il prodotto nello stesso salvataggio
  update public.vendite set riordino = oggi + 40 where id = v returning azione_riordino_id into a;
  if a is null then raise exception 'riordino rimesso: nessuna telefonata'; end if;
  update public.vendite set riordino = null, consegna = null, prodotto = 'ZZ altro' where id = v;
  if exists (select 1 from public.azioni where contatto_id = c) then raise exception 'tolti insieme: resta un''azione'; end if;
  insert into esiti (cosa) values ('rimesso e poi tolti insieme: Agenda vuota');
  -- consegna portata a oggi: via il promemoria
  update public.vendite set consegna = oggi + 5 where id = v returning azione_consegna_id into b;
  update public.vendite set consegna = oggi where id = v;
  if b is null or exists (select 1 from public.azioni where id = b) then raise exception 'consegna a oggi: promemoria rimasto'; end if;
  insert into esiti (cosa) values ('consegna a oggi: via il promemoria');
  -- telefonata già fatta: resta nello storico
  update public.vendite set riordino = oggi + 40 where id = v returning azione_riordino_id into a;
  update public.azioni set completata = true, esito = 'Ordine' where id = a;
  update public.vendite set riordino = null where id = v returning azione_riordino_id into b;
  if b is distinct from a or not exists (select 1 from public.azioni where id = a) then raise exception 'telefonata completata sparita'; end if;
  insert into esiti (cosa) values ('telefonata già fatta: resta');
  -- telefonata eliminata dall'Agenda: la vendita tiene la sua data; «Annulla» la rimette
  insert into public.vendite (user_id, contatto_id, data, brand, prodotto, vp, sconto, riordino)
    values (u.id, c, oggi, 'Home', 'ZZ due', 5, 0, oggi + 60) returning id, azione_riordino_id into w, a;
  perform public.elimina_azione(a);
  select * into x from public.vendite where id = w;
  if x.riordino is null or x.azione_riordino_id is not null then raise exception 'elimina_azione: vendita sbagliata'; end if;
  perform public.annulla_elimina_azione(a);
  if (select azione_riordino_id from public.vendite where id = w) is distinct from a then raise exception 'annulla_elimina_azione: legame perso'; end if;
  insert into esiti (cosa) values ('elimina e annulla dall''Agenda: come prima');
  -- eliminare la vendita toglie la sua telefonata
  delete from public.vendite where id = w;
  if exists (select 1 from public.azioni where id = a) then raise exception 'vendita eliminata: telefonata rimasta'; end if;
  insert into esiti (cosa) values ('vendita eliminata: via la telefonata');
  delete from public.vendite where id = v; delete from public.azioni where contatto_id = c;
  reset role;
  select count(*) into altre2 from public.azioni;
  if altre2 <> altre then raise exception 'azioni degli altri toccate: % → %', altre, altre2; end if;
  insert into esiti (cosa) values ('azioni degli altri: intatte');
  select string_agg(cosa, ' · ' order by esiti.n) into r from esiti;
  raise exception 'PROVA FINITA, tutto ok: %', r;
end $$;
rollback;
