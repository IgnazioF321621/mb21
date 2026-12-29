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
