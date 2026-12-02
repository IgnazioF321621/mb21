-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 229 (Ignazio 02/12/2026): i prompt per le schede Prospect — chi ha detto no o «non ora» e chi non è mai stato contattato — con una
-- PROTEZIONE per tornare alla versione di prima («Nell'implementare usa anche una protezione per tornare alla versione prima dei prompt»).
--   1. tre prompt nuovi in `prompt_templates`, categoria 'Prospect': ripresa_no · perche_no · primo_contatto (i 4 'Partner' della nota 228 non si toccano)
--   2. `prompt_templates_storia`: tabella nuova, la copia di ogni versione di prima
--   3. trigger su `prompt_templates` (modifica approvata da Ignazio, «ok» del 02/12): prima di ogni modifica o cancellazione salva da solo la riga di prima
--   4. funzioni per l'Admin e la Regia: prompt_spegni(categoria) · prompt_accendi(categoria) · prompt_ripristina(codice)
-- Gesti per tornare indietro (l'Admin, o la Regia dalla sessione diretta del database: vedi prompt_chi_puo):
--   select public.prompt_spegni('Prospect');          -- la riga «Prompt» sparisce dalle schede Prospect: l'app è come prima della nota 229
--   select public.prompt_accendi('Prospect');         -- li rimette
--   select public.prompt_ripristina('ripresa_no');    -- rimette il testo della versione salvata più recente (il cambio finisce a sua volta nella storia)
-- Per togliere del tutto la nota 229 dal database (nell'ordine):
--   drop trigger if exists prompt_templates_storia_trg on public.prompt_templates;
--   drop function if exists public.prompt_templates_salva_storia();
--   drop function if exists public.prompt_chi_puo(name);
--   drop function if exists public.prompt_spegni(text); drop function if exists public.prompt_accendi(text); drop function if exists public.prompt_ripristina(text);
--   drop table if exists public.prompt_templates_storia;
--   delete from public.prompt_templates where categoria = 'Prospect';
-- (il codice dell'app sta in un commit solo; senza prompt 'Prospect' attivi la riga non compare)
-- ═══════════════════════════════════════════════════════════

-- 2. la storia delle versioni
create table if not exists public.prompt_templates_storia (
  id bigint generated always as identity primary key,
  template_id uuid,
  codice text not null,
  titolo text,
  categoria text,
  testo text,
  attivo boolean,
  ordine integer,
  operazione text not null,               -- 'UPDATE' o 'DELETE': cosa è successo dopo questa versione
  salvata_il timestamptz not null default now(),
  salvata_da uuid                          -- utenti.id di chi ha fatto il cambio (null dal server)
);
create index if not exists prompt_templates_storia_codice on public.prompt_templates_storia (codice, salvata_il desc);
alter table public.prompt_templates_storia enable row level security;
create policy prompt_templates_storia_admin_legge on public.prompt_templates_storia
  for select to authenticated using (public.is_admin());
-- nessuna regola di scrittura: ci scrive solo il trigger (security definer)
revoke all on public.prompt_templates_storia from public, anon;
grant select on public.prompt_templates_storia to authenticated;
grant all on public.prompt_templates_storia to service_role;
comment on table public.prompt_templates_storia is 'Pagine 229: le versioni di prima dei prompt (una riga a ogni modifica o cancellazione di prompt_templates), per prompt_ripristina. Legge solo l''Admin.';

-- 3. il trigger che salva la versione di prima
create or replace function public.prompt_templates_salva_storia() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.prompt_templates_storia (template_id, codice, titolo, categoria, testo, attivo, ordine, operazione, salvata_da)
  values (old.id, old.codice, old.titolo, old.categoria, old.testo, old.attivo, old.ordine, tg_op, public.utente_corrente());
  return case when tg_op = 'DELETE' then old else new end;
end $$;
revoke execute on function public.prompt_templates_salva_storia() from public, anon, authenticated;
drop trigger if exists prompt_templates_storia_trg on public.prompt_templates;
create trigger prompt_templates_storia_trg before update or delete on public.prompt_templates
  for each row execute function public.prompt_templates_salva_storia();

-- 4. i gesti per tornare indietro. Chi può: l'Admin dall'app (is_admin()), chi entra dal server con la chiave service_role, e la sessione diretta
-- del database (la Regia con `supabase db query --linked`: entra come postgres, senza auth.uid()). Dall'app ogni richiesta arriva con session_user
-- 'authenticator' (current_user qui dentro è il proprietario della funzione, per questo non si usa); authenticated non-Admin e anon restano fuori.
-- `p_sessione` serve solo alle prove (si può provare il caso 'authenticator' da una sessione diretta); le funzioni la chiamano senza.
create or replace function public.prompt_chi_puo(p_sessione name default session_user) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin()
      or coalesce(auth.jwt() ->> 'role', '') = 'service_role'
      or p_sessione <> 'authenticator';
$$;
revoke execute on function public.prompt_chi_puo(name) from public, anon, authenticated;
grant execute on function public.prompt_chi_puo(name) to service_role;

create or replace function public.prompt_spegni(p_categoria text) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.prompt_chi_puo() then raise exception 'Solo l''Admin'; end if;
  update public.prompt_templates set attivo = false where categoria = p_categoria and attivo;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.prompt_accendi(p_categoria text) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.prompt_chi_puo() then raise exception 'Solo l''Admin'; end if;
  update public.prompt_templates set attivo = true where categoria = p_categoria and not attivo;
  get diagnostics n = row_count;
  return n;
end $$;

-- Rimette la versione salvata più recente di un prompt (anche se era stato cancellato). Il prompt di adesso finisce nella storia, quindi
-- chiamarla due volte di fila torna alla versione da cui si era partiti.
create or replace function public.prompt_ripristina(p_codice text) returns text
language plpgsql security definer set search_path = public as $$
declare s public.prompt_templates_storia;
begin
  if not public.prompt_chi_puo() then raise exception 'Solo l''Admin'; end if;
  select * into s from public.prompt_templates_storia where codice = p_codice order by salvata_il desc, id desc limit 1;
  if not found then raise exception 'Nessuna versione salvata di %', p_codice; end if;
  if exists (select 1 from public.prompt_templates where codice = p_codice) then
    update public.prompt_templates set titolo = s.titolo, categoria = s.categoria, testo = s.testo, attivo = s.attivo, ordine = s.ordine where codice = p_codice;
  else
    insert into public.prompt_templates (codice, titolo, categoria, testo, attivo, ordine) values (s.codice, s.titolo, s.categoria, s.testo, s.attivo, s.ordine);
  end if;
  return 'Rimessa la versione del ' || to_char(s.salvata_il at time zone 'Europe/Rome', 'DD/MM/YYYY HH24:MI');
end $$;

revoke execute on function public.prompt_spegni(text) from public, anon;
revoke execute on function public.prompt_accendi(text) from public, anon;
revoke execute on function public.prompt_ripristina(text) from public, anon;
grant execute on function public.prompt_spegni(text) to authenticated, service_role;
grant execute on function public.prompt_accendi(text) to authenticated, service_role;
grant execute on function public.prompt_ripristina(text) to authenticated, service_role;

-- 1. i tre prompt Prospect (segnaposto che l'app riempie: {{nome}} {{profilo}} {{interesse}} {{esito}} {{data_esito}} {{contatti_fatti}} {{storia}}
-- {{note}} {{motivo_no}} {{ultimo_incontro}} {{conosciuto_tramite}}; senza dato restano [DA COMPILARE])
insert into public.prompt_templates (codice, titolo, categoria, ordine, testo) values
('ripresa_no', 'Riprendere un no', 'Prospect', 110, $t$Sei un leader di rete che aiuta a riprendere i contatti con chi ha detto no, con rispetto e senza pressione.
Persona: {{nome}} — {{profilo}}
Interesse mostrato: {{interesse}}
Com'è andata: {{esito}} il {{data_esito}}, contattato {{contatti_fatti}} volte
Storia dei contatti: {{storia}}
Note: {{note}}
Motivo del no, se lo sappiamo: {{motivo_no}}
Cosa è cambiato da allora: [DA COMPILARE]
Proponi 3 modi diversi di ricontattarlo: 1) un saluto personale, senza proposte; 2) i prodotti, da cliente; 3) l'invito a un evento. Per ognuno scrivi il primo messaggio WhatsApp: breve (massimo 3 frasi), caldo, che consiglia e non insiste, senza promesse di guadagno, nelle regole Amway. Dimmi quale dei 3 sceglieresti e perché. Se manca un'informazione, dillo, non inventare.$t$),
('perche_no', 'Perché ha detto no', 'Prospect', 120, $t$Sei un leader esperto che rilegge un incontro andato male per capire cosa è successo davvero.
Persona: {{nome}} — {{profilo}}
Cosa avevamo presentato: {{ultimo_incontro}}
Interesse mostrato: {{interesse}}
Esito: {{esito}} il {{data_esito}}
Motivo detto: {{motivo_no}}
Note: {{note}}
Rispondi così: 1) cosa gli interessava davvero rispetto a cosa abbiamo presentato; 2) qual è la vera obiezione dietro le parole; 3) cosa avrei potuto fare diversamente; 4) quando ha senso riprovare e con quale gancio. Sii sincero e concreto. Se le note sono poche, dillo.$t$),
('primo_contatto', 'Il primo contatto', 'Prospect', 130, $t$Sei un leader di rete che aiuta a fare il primo contatto con una persona che conosciamo, con rispetto e senza pressione.
Persona: {{nome}} — {{profilo}}
Come la conosciamo: {{conosciuto_tramite}}
Interesse che potrebbe avere: {{interesse}}
Note: {{note}}
Che rapporto abbiamo e da quanto non ci sentiamo: [DA COMPILARE]
Prima mettiti nei suoi panni: cosa sta vivendo una persona così adesso, cosa le farebbe piacere sentirsi dire, cosa la metterebbe sulla difensiva.
Poi proponi 2 approcci diversi (per esempio: risentirsi da amici · un consiglio sui prodotti · la curiosità per un progetto). Per ognuno scrivi:
1) l'apertura per telefono, 2-3 frasi naturali, che chiedono di lei prima di parlare di altro;
2) il primo messaggio WhatsApp, breve (massimo 3 frasi), caldo, senza link e senza proposte di guadagno.
Dimmi quale dei 2 sceglieresti con questa persona e perché. Consigli, mai pressione, nelle regole Amway. Se manca un'informazione, dillo, non inventare.$t$)
on conflict (codice) do nothing;
