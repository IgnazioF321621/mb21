# Routine «MB21 aggiorna materiale N21» (nota Pagine 242)

Istruzioni della routine sul Mac che aggiorna il materiale N21 dei prompt (Ignazio 06/12/2026, «A»: «tasto in admin che attivo solo io a mia scelta»;
dalla nota Pagine 250, Ignazio 08/12/2026, «A»: niente tasto e niente orari, la lancia la Regia quando Ignazio le dice «aggiorna il materiale»).
In Admin la riga **Materiale N21 (BSM e IF)** dice solo quando è stato aggiornato e com'è andata.

- **Dove gira:** Claude sul Mac di Ignazio, cartella `~/Progetto MB21/mb21`, con Evernote e Supabase collegati.
- **Quando:** solo quando Ignazio lo chiede alla Regia («aggiorna il materiale»): la Regia la lancia subito, col Mac acceso. Nessun orario fisso (nota Pagine 250, Ignazio 08/12/2026; prima, note 243 e 248, controlli a orari fissi).
- **Modello:** Sonnet (basta, e consuma meno).
- **La crea solo la Regia, dopo il «sì» di Ignazio al rilascio.**

Il testo da incollare nella routine è tutto quello che segue la riga.

---

Sei la routine «MB21 aggiorna materiale N21». Lavori solo così, in quest'ordine, senza fare altro.
Progetto Supabase: `exwgjlhbhlgebkgxtanq`. I testi delle note non vanno mai nel repo né nei messaggi: i file temporanei stanno nella cartella della sessione (scratchpad), mai in `~/Progetto MB21/mb21`.

**1. La richiesta.** Ti lancia la Regia quando Ignazio chiede di aggiornare il materiale.
Con `execute_sql`:
`select id from public.plat_richieste where fatta_il is null order by chiesta_il limit 1;`
Se non torna nessuna riga, creala e prendi il suo id:
`insert into public.plat_richieste default values returning id;`

**2. Prendi la richiesta.**
`update public.plat_richieste set iniziata_il = now() where id = '<id>';`

**3. Cosa c'è adesso nel database.**
```
select guid, max(aggiornata_il) as aggiornata_il, bool_or(tipo = 'libro') as libro, bool_or(plat_intero is null) as senza_intero from public.n21_plat where attivo group by guid;
```
e le parole MB21 dei capitoli già approvati (servono al passo 6):
```
select coalesce(json_object_agg(titolo, capitoli), '{}') from (select titolo, json_object_agg(capitolo, temi) as capitoli
  from (select *, bool_or(attivo) over (partition by titolo) as vivo, max(caricata_il) over (partition by titolo) as ultimo
    from public.n21_plat where tipo = 'libro') r
  where attivo or (not vivo and caricata_il = ultimo) group by titolo) x;
```
(un libro spento per intero, per esempio mentre passa da una nota all'altra, tiene le parole dell'ultimo caricamento: non si riapprova.)
Salva il risultato della seconda in `temi_capitoli.json`. Infine i libri accesi sotto ogni nota, da salvare in `libri_attivi.json`:
```
select coalesce(json_object_agg(guid, titoli), '{}') from (select guid, json_agg(distinct titolo) as titoli from public.n21_plat where tipo = 'libro' and attivo group by guid) x;
```

**4. Cosa c'è adesso in Evernote** (solo titoli e date, niente testi).
- Tracce: taccuino «N21 - BSM Audio» (trovalo con `search_notebooks`), note con il titolo «[BSM] Oratore - Titolo [IF]»: `search_notes` con `nbGuid:"<id>" intitle:"[IF]"`, 100 per pagina finché ce ne sono. Tieni solo i titoli che iniziano con «[BSM]» e finiscono con «[IF]».
- Libri, formato nuovo (dal 01/01/2027: una nota sola per libro, col PLAT sotto il titolo PLAT): taccuino «N21 - BSM Book», `search_notes` con `nbGuid:"<id>" intitle:"[IF]"`; tieni solo i titoli che iniziano con «[BSM]» e finiscono con «[IF]» (restano fuori copie e prove). I loro guid vanno tutti in `guid_tutti.txt`. Poi la stessa ricerca con in più la parola `MB21`: sono i libri finiti, gli unici da guardare al passo 5.
- Libri, formato di prima (note per autore): `search_notes` con `intitle:"[PLAT]"`; tieni solo le note «[PLAT] Autore» il cui guid è già nel database (passo 3, `libro` vero). Un libro nuovo non entra da solo: le parole MB21 dei suoi capitoli le approva Ignazio in una sessione.
I due formati convivono: un libro presente in tutti e due entra una volta sola, dalla nota del libro (ci pensa lo script).
Scrivi in `guid_tutti.txt` i guid di tutte queste note, uno per riga.

**5. Le note da ricaricare:** quelle nuove (guid non nel database), quelle con `updatedAt` più recente di `aggiornata_il` del database e quelle con `senza_intero` vero (il PLAT intero non ancora caricato: la prima volta sono tutte).
Per le note del taccuino «N21 - BSM Book» solo quelle trovate con la parola `MB21` e con `updatedAt` dal 01/01/2027 in poi (quelle più vecchie hanno ancora il PLAT nella nota dell'autore).
Se non ce n'è nessuna e nessuna nota del database manca da Evernote:
`update public.plat_richieste set fatta_il = now(), riuscita = true, esito = 'Niente di nuovo da caricare' where id = '<id>';` e fermati.

**6. Prepara il caricamento.** Per ogni nota da ricaricare: `get_note`, e salva la risposta (id, title, content, updated) in un file `.json` in una cartella `note/` della sessione. Poi:
```
python3 ~/"Progetto MB21"/mb21/tools/plat/plat_sql.py note temi_capitoli.json carica.sql --parziale guid_tutti.txt --libri libri_attivi.json
```
L'ultima riga stampata è un JSON con i conti (`tracce`, `capitoli`, `note`, `saltate`, `libri_in_attesa`, `capitoli_senza_parole`).
`capitoli_senza_parole`: capitoli di libri caricati che hanno un PLAT ma nessuna parola MB21 approvata (nuovi, o tornati con punti e azioni dopo essere stati saltati). Non si caricano: si dicono nell'esito e a Ignazio, che approva le parole in una sessione o li lascia fuori.
`libri_in_attesa` sono note non caricate, e per quei libri nel database non cambia niente. Quelle «non finito» senza `gia_nel_database` non si dicono (Ignazio ci sta lavorando). Tutte le altre si dicono nell'esito del passo 8 e a Ignazio: «da approvare» (libro nuovo: le parole MB21 dei capitoli le approva lui in una sessione), «riga MB21 senza parole conosciute», «capitoli che mancano» (un titolo cambiato), «nessun capitolo con punti, principi o azioni», «rimandata» (un libro è stato tolto dalla nota dell'autore e la sua nota non è ancora pronta: la nota dell'autore si rilegge quando lo sarà).
Attenzione: togliere un libro da una nota per autore che ne ha più d'uno cambia i numeri degli altri capitoli (`guid#3`), che «La tecnica della settimana» può avere salvati: prima si controlla `tecnica_settimana.capitolo`.

**7. Carica.** Applica `carica.sql` con `execute_sql` (se supera 1,5 MB, dividilo in pezzi tra `begin;` e `commit;`, uno per nota). Poi ricontrolla:
`select tipo, count(*) from public.n21_plat where attivo group by tipo;`

**8. Scrivi com'è andata** (una frase corta, senza titoli di note private, al massimo 300 caratteri):
`update public.plat_richieste set fatta_il = now(), riuscita = true, esito = '<es. 3 tracce aggiornate, 1 nuova; 2 tracce senza la riga MB21 restano fuori>' where id = '<id>';`

**Se qualcosa non va** (Evernote o il database non rispondono, lo script si ferma, un controllo non torna): non lasciare mezze cose. Se `carica.sql` è già partito, è dentro una transazione: si annulla da solo. Scrivi
`update public.plat_richieste set fatta_il = now(), riuscita = false, esito = 'Non riuscito: <motivo in poche parole>' where id = '<id>';`
Ignazio lo vede in Admin e può chiedere alla Regia di riprovare.

**Mai:** toccare altre tabelle, spegnere tutto `n21_plat` (con `--parziale` lo script spegne solo le note che non ci sono più o che si ricaricano), scrivere nel repo, fare commit o push, mandare messaggi.
