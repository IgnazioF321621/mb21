-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 239 (Ignazio 06/12/2026, «si» al disegno a tendina): le parti [DA COMPILARE] dei prompt diventano scelte a tendina.
--   prompt_voci → una riga per voce: codice del prompt (prompt_templates.codice), campo (la riga del prompt prima dei due punti, com'è nel testo,
--   con i segnaposto: es. «L'ultima cosa che so di {{lui_lei}}»), testo della voce, ordine. tolta_il: la voce tolta dall'Admin (resta, non si cancella).
-- Tutti quelli entrati leggono; aggiunge e toglie SOLO l'Admin (Ignazio: «solo io possa aggiungere delle voci»): le regole di scrittura sono
-- is_admin() anche qui, non solo nell'app. Nessuna regola di cancellazione: togliere = update di tolta_il. La partner che non trova una voce la
-- segnala («Segnala che manca»): una riga nella tabella segnalazioni che c'è già, motivo 'idea'.
-- Nel testo di una voce: {{o_a}} e {{lui_lei}} li riempie l'app con i dati della persona; {{evento_agenda}} = il prossimo SdS/OPEN dell'Agenda.
-- Solo una tabella nuova: l'app online non la usa; prompt_templates e segnalazioni non si toccano. Costo zero (una lettura piccola all'apertura del foglio).
-- Si può applicare prima dell'app (l'app di adesso non la legge). Per tornare indietro: drop table public.prompt_voci;
-- Progetto: exwgjlhbhlgebkgxtanq (mb21). Si applica con `supabase db push`.
-- ═══════════════════════════════════════════════════════════

create table public.prompt_voci (
  id        uuid primary key default gen_random_uuid(),
  codice    text not null check (char_length(btrim(codice)) between 1 and 60),
  campo     text not null check (char_length(btrim(campo)) between 1 and 200),
  testo     text not null check (char_length(btrim(testo)) between 1 and 120),
  ordine    integer not null default 0,
  creata_il timestamptz not null default now(),
  creata_da uuid default auth.uid(),
  tolta_il  timestamptz
);
create unique index prompt_voci_una_volta on public.prompt_voci (codice, campo, testo) where tolta_il is null;

alter table public.prompt_voci enable row level security;
create policy prompt_voci_leggi on public.prompt_voci
  for select to authenticated using (public.utente_corrente() is not null);
create policy prompt_voci_admin_aggiunge on public.prompt_voci
  for insert to authenticated with check (public.is_admin());
create policy prompt_voci_admin_toglie on public.prompt_voci
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.prompt_voci from public, anon;
grant select, insert, update on public.prompt_voci to authenticated;
grant select, insert, update, delete on public.prompt_voci to service_role;

-- Le voci di base approvate da Ignazio (nota 239). «Il suo obiettivo, con parole sue» del Piano 30-60-90 resta senza voci: si scrive.
insert into public.prompt_voci (codice, campo, testo, ordine) values
  ('prepara_telefonata', 'Cosa voglio ottenere da questa chiamata', 'Fissare un incontro', 10),
  ('prepara_telefonata', 'Cosa voglio ottenere da questa chiamata', 'Invitare a un evento', 20),
  ('prepara_telefonata', 'Cosa voglio ottenere da questa chiamata', 'Far provare un prodotto', 30),
  ('prepara_telefonata', 'Cosa voglio ottenere da questa chiamata', 'Solo risentirci', 40),
  ('primo_contatto', 'Che rapporto abbiamo e da quanto non ci sentiamo', 'Amic{{o_a}} strett{{o_a}}', 10),
  ('primo_contatto', 'Che rapporto abbiamo e da quanto non ci sentiamo', 'Conoscente', 20),
  ('primo_contatto', 'Che rapporto abbiamo e da quanto non ci sentiamo', 'Parente', 30),
  ('primo_contatto', 'Che rapporto abbiamo e da quanto non ci sentiamo', 'Collega', 40),
  ('primo_contatto', 'Che rapporto abbiamo e da quanto non ci sentiamo', 'Ci sentiamo spesso', 50),
  ('primo_contatto', 'Che rapporto abbiamo e da quanto non ci sentiamo', 'Da qualche mese', 60),
  ('primo_contatto', 'Che rapporto abbiamo e da quanto non ci sentiamo', 'Da più di un anno', 70),
  ('ripresa_no', 'L''ultima cosa che so di {{lui_lei}}', 'Ha cambiato lavoro', 10),
  ('ripresa_no', 'L''ultima cosa che so di {{lui_lei}}', 'Si è sposat{{o_a}}', 20),
  ('ripresa_no', 'L''ultima cosa che so di {{lui_lei}}', 'Ha avuto un figlio', 30),
  ('ripresa_no', 'L''ultima cosa che so di {{lui_lei}}', 'Si è trasferit{{o_a}}', 40),
  ('ripresa_no', 'L''ultima cosa che so di {{lui_lei}}', 'Non so nulla', 50),
  ('ripresa_no', 'Evento a cui potrei invitarl{{o_a}}', '{{evento_agenda}}', 10),
  ('ripresa_no', 'Evento a cui potrei invitarl{{o_a}}', 'Serata prodotti', 20),
  ('ripresa_no', 'Evento a cui potrei invitarl{{o_a}}', 'Incontro a due', 30),
  ('ripresa_no', 'Evento a cui potrei invitarl{{o_a}}', 'Nessuno per ora', 40),
  ('agenda_1a1', 'Sfide attuali', 'Pochi contatti', 10),
  ('agenda_1a1', 'Sfide attuali', 'Poche presentazioni', 20),
  ('agenda_1a1', 'Sfide attuali', 'Poco tempo', 30),
  ('agenda_1a1', 'Sfide attuali', 'Si scoraggia', 40),
  ('agenda_1a1', 'Sfide attuali', 'Clienti fermi', 50),
  ('feedback', 'Cosa sta facendo bene (2-3 cose)', 'Contatta ogni giorno', 10),
  ('feedback', 'Cosa sta facendo bene (2-3 cose)', 'Viene agli eventi', 20),
  ('feedback', 'Cosa sta facendo bene (2-3 cose)', 'Ascolta i BSM', 30),
  ('feedback', 'Cosa sta facendo bene (2-3 cose)', 'Segue i clienti', 40),
  ('feedback', 'Dove è indietro, con un esempio concreto (per esempio «3 settimane senza una presentazione»)', 'Settimane senza presentazioni', 10),
  ('feedback', 'Dove è indietro, con un esempio concreto (per esempio «3 settimane senza una presentazione»)', 'Nessun contatto nuovo', 20),
  ('feedback', 'Dove è indietro, con un esempio concreto (per esempio «3 settimane senza una presentazione»)', 'Salta gli eventi', 30),
  ('feedback', 'Come si presenta una buona performance', '2 presentazioni a settimana', 10),
  ('feedback', 'Come si presenta una buona performance', '5 contatti a settimana', 20),
  ('piano_30_60_90', 'Strumenti che userà', 'BSM', 10),
  ('piano_30_60_90', 'Strumenti che userà', 'Libri', 20),
  ('piano_30_60_90', 'Strumenti che userà', 'Eventi', 30),
  ('piano_30_60_90', 'Strumenti che userà', 'App Amway', 40);

-- controllo finale: 38 voci, e ogni campo esiste davvero nel suo prompt, come riga «campo: … [DA COMPILARE]»
do $$
begin
  if (select count(*) from public.prompt_voci) <> 38
     or exists (select 1 from (select distinct codice, campo from public.prompt_voci) v
                where not exists (select 1 from public.prompt_templates t where t.codice = v.codice
                                  and t.testo like '%' || v.campo || ':%[DA COMPILARE]%')) then
    raise exception 'Nota 239: le voci non corrispondono ai campi dei prompt';
  end if;
end $$;
