-- ═══════════════════════════════════════════════════════════
-- Nota Pagine 232 (Ignazio 03/12/2026: «si e utilizziamo solo la parte PLAT di ogni nota elaborata con [BSM ] e [IF]»; proposta approvata: «proviamo»).
-- Solo aggiunte: la tabella nuova `n21_plat`, copia privata del PLAT corto (titoli dei punti, principi, azioni) delle note [BSM] [IF] del taccuino
-- «N21 - BSM Audio» e, un capitolo per riga, degli 8 libri [IF] (note «[PLAT] Autore»; Ignazio 03/12: «si» ai libri). Quando si tocca «Copia» l'app aggiunge al prompt i PLAT delle note più adatte (regola dei temi in lista.js).
-- I testi delle note stanno SOLO qui nel database, mai nel repo (pubblico): li carica una sessione con Evernote collegato, su richiesta («aggiorna i PLAT»).
-- Gesti per tornare indietro (l'Admin, o la Regia dalla sessione diretta del database, come nella 229):
--   select public.plat_accendi(false);   -- spegne tutte le righe: l'app copia i prompt come prima della 232
--   select public.plat_accendi(true);    -- le riaccende
-- Per togliere del tutto la nota 232 dal database:
--   drop function if exists public.plat_accendi(boolean); drop table if exists public.n21_plat;
-- ═══════════════════════════════════════════════════════════

create table if not exists public.n21_plat (
  id text primary key,                       -- traccia: il guid della nota; libro: guid + '#' + numero del capitolo
  guid text not null,                        -- guid della nota in Evernote (per un libro, la nota [PLAT] dell'autore)
  tipo text not null default 'traccia' check (tipo in ('traccia', 'libro')),
  oratore text not null,                     -- per un libro: l'autore
  titolo text not null,                      -- titolo della traccia o del libro, senza [BSM] e [IF]
  capitolo text,                             -- solo per un libro: il capitolo (una riga per capitolo)
  bsm text,                                  -- la categoria della riga «BSM:» (Avvio, Dare Seguito, Lista e Contatti…)
  temi text[] not null default '{}',         -- traccia: la riga «MB21:» in fondo alla nota, divisa; libro: assegnati al caricamento (stesse parole)
  plat text not null,                        -- il PLAT corto: Punti · Principi · Azioni
  aggiornata_il timestamptz,                 -- ultima modifica della nota in Evernote (per ricaricare solo le cambiate)
  caricata_il timestamptz not null default now(),
  attivo boolean not null default true
);
alter table public.n21_plat enable row level security;
create policy n21_plat_legge on public.n21_plat
  for select to authenticated using (public.utente_corrente() is not null);
create policy n21_plat_admin_scrive on public.n21_plat
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
-- la sessione diretta del database e la chiave service_role non passano da RLS
revoke all on public.n21_plat from public, anon;
grant select, insert, update, delete on public.n21_plat to authenticated, service_role;
comment on table public.n21_plat is 'Pagine 232: PLAT corto delle note [BSM] [IF] di «N21 - BSM Audio», aggiunto ai prompt copiati. Legge chi è entrato, scrive l''Admin. Testi solo qui, mai nel repo.';

-- spegne o riaccende tutte le righe insieme
create or replace function public.plat_accendi(p_attivo boolean) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.prompt_chi_puo() then raise exception 'Solo l''Admin'; end if;
  update public.n21_plat set attivo = p_attivo where attivo is distinct from p_attivo;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.plat_accendi(boolean) from public, anon;
grant execute on function public.plat_accendi(boolean) to authenticated, service_role;
