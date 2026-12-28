-- Vendite vecchie registrate adesso: niente telefonata di riordino (Ignazio 28/12/2026, «Toglile e cambia la regola»).
-- MODIFICA di una funzione esistente, con il suo ok. Prima, con un riordino già passato da tempo, la telefonata nasceva per il giorno dopo.
-- Cambia una riga sola di mb21_vendita_agenda: con `riordino` più vecchio di 90 giorni non nasce nessuna telefonata. Tutto il resto è identico.
-- Le telefonate già in agenda non si toccano qui. La copia delle due tolte con lo stesso ok sta in `copia_riordini_vecchi` (RLS accesa senza regole, chiusa all'app).
-- Per tornare indietro: la funzione di 20260918103000_vendite_agenda.sql e successive, cioè questa senza «and new.riordino >= oggi - 90».

create table if not exists public.copia_riordini_vecchi (azione_id uuid primary key, vendita_id uuid, azione jsonb not null, copiato_il timestamptz not null default now());
alter table public.copia_riordini_vecchi enable row level security;
revoke all on public.copia_riordini_vecchi from anon, authenticated;
comment on table public.copia_riordini_vecchi is 'Copia delle telefonate di riordino tolte il 28/12/2026, nate da vendite vecchie registrate dopo';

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
      delete from public.azioni where id = aperta;
      new.azione_riordino_id := null;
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
      delete from public.azioni where id = aperta;
      new.azione_consegna_id := null;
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
