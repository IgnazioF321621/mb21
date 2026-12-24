# MB21 v4.0 — La stella cometa di ogni sessione

Vale per **ogni sessione, agente e subagente** che lavora su questa cartella. Riscritto il 30/09/2026 con Ignazio.
Contesto completo: `docs/MB21_v4_Brief_Sviluppo.md` · mappa tecnica: `STRUTTURA.md` · lavori: `CANTIERI.md` · lezioni: `LEZIONI.md`.

## 🔒 0. Regola fondamentale e obbligatoria: una domanda per volta (Ignazio 04/10/2026)
**Vale per ogni sessione, agente e subagente, in qualsiasi modalità e in ogni ramo di lavoro.** Quando serve una risposta di Ignazio:
1. **Una sola domanda per volta**, breve e in parole semplici, con le scelte possibili (e quella consigliata) se ce ne sono.
2. **Poi ci si ferma e si aspetta la risposta.** Non si elencano altre domande, non si mettono domande «in fondo» insieme alla prima, non si prosegue indovinando.
3. **Avuta la risposta, si propone la domanda successiva** (sempre una sola), e così via. Le domande che dipendono dalla risposta alla prima non si fanno finché la prima non ha risposta.
4. Quello che non dipende dalla risposta si fa intanto; quello che ne dipende resta fermo e lo si dice.
5. Il resoconto a 6 punti (§ 10) fa eccezione solo per la forma: il punto 6 contiene **una sola** domanda, la più importante. Le altre restano in una nota Evernote (§ 7) e si fanno una alla volta, dopo.

## ⭐ 1. Stella cometa (Ignazio 19/09/2026)
**Il nostro motto (Ignazio 22/10/2026): MB21 è la stella cometa. Tutto deve essere semplice, intuitivo e veloce.** Si tende sempre a semplificare: ogni cosa che si aggiunge o si cambia si misura su queste tre parole.
**Da qualsiasi punto dell'app mi trovo, il percorso deve essere veramente semplice, e tutto collegato di conseguenza.** Ogni schermata porta da sola al passo dopo; una cosa fatta in un punto si ritrova già fatta negli altri (niente da riscrivere, niente da andare a cercare). Prima di proporre o costruire qualcosa chiedersi: «da qui, il passo dopo è a un tocco? e quello che ho appena fatto, dove altro deve comparire?»

Tre domande prima di ogni scelta:
- **Nei panni di un nuovo:** chi apre l'app per la prima volta capisce subito cosa toccare? Una domanda chiara in cima, un gesto solo per volta, il conto scritto a parole («Messi 3 su 3»), niente sigle né segni da interpretare.
- **Consigli, mai ordini:** nei testi che i partner leggono niente imperativi («compra», «fai», «abbonati»); si consiglia, si dà direzione e visione.
- **Stessa schermata, stesso codice ovunque:** prima di cambiare un modulo, un formato o un flusso, cercare con grep tutti i posti che lo mostrano (Agenda, scheda, Report/Griglia, Dashboard…) e cambiarli tutti insieme con una funzione condivisa.

## 2. Come parlare con Ignazio
- **Italiano, risposte concise.** Ignazio non è programmatore: zero gergo; se serve un termine tecnico, una frase per spiegarlo.
- **Onestà sulla confidenza:** se non sei certo, fermati e proponi come verificarlo. Mai tirare a indovinare.
- **Niente over-engineering:** una soluzione sola, la più semplice che funziona.
- **Ora di Roma** (Europe/Rome), date all'italiana.

## 3. Le due modalità di lavoro
**A. In chat con Ignazio (normale):** un passo alla volta; finito un passo ci si ferma e si aspetta «ok» o «fatto».

**B. Autonoma su un titolo** — parte quando Ignazio scrive «lavora in autonomia sul titolo X» (o simile). Una sessione, un titolo.
1. Leggere in Evernote (spazio «MB21», taccuino «MB - X», vedi § 7) le note del titolo X e partire dalla prima senza ✅.
2. Per ogni riga: capire → costruire → provare → salvare in locale (§ 5) → spuntare la nota in Evernote (✅, § 7) → passare alla successiva. Senza chiedere «procedo?».
3. **Fermarsi solo se:**
   - serve un'autorizzazione (§ 4 database, § 5 pubblicazione, § 6 cose che funzionano);
   - la nota non è chiara, o ci sono due modi diversi di farla che cambiano ciò che vede il partner;
   - c'è un blocco (errore che non si risolve, prova che fallisce, pezzo mancante di un'altra sessione).
   Quando ci si ferma: **una domanda sola**, breve, con cosa è fatto e cosa aspetta (regola fondamentale § 0: una domanda per volta, poi si aspetta la risposta). Avuta la risposta si riparte da soli.
4. Lavori nuovi o difetti visti strada facendo, **anche se sono di un altro titolo** (es. la sessione Evernote nota un difetto in Azioni): non si fanno e non si dimenticano. Si scrivono subito in Evernote, nel taccuino giusto e al loro posto (§ 7), e si avvisa Ignazio con la riga di spiegazione del § 7 (dove l'hai messo, al quale posto, perché).
5. A fine titolo (o quando Ignazio dice «basta»): **un solo resoconto a 6 punti** (§ 10).

## 4. 🔒 Regola fondamentale: il database
Il database Supabase è **uno solo, quello vero**: lo usano ogni giorno i partner con l'app online. Ogni sessione lo tratta così:

**Si può fare senza chiedere**
- Leggere.
- **Aggiungere** cose nuove che l'app online non usa: tabelle nuove, campi nuovi facoltativi, funzioni nuove.
- Scrivere note nella lista dei lavori in Evernote (§ 7).
- Prove con dati finti, cancellate subito dopo (o fatte dentro una prova annullata).

**Solo con l'«ok» esplicito di Ignazio**
- **Modificare, rinominare o cancellare** qualcosa che esiste già: tabelle, campi, funzioni, regole di accesso, trigger.
- Aggiungere a una tabella esistente qualcosa che cambia come si comporta (campo obbligatorio, trigger, nuova regola di accesso).
- Toccare i **dati veri** dei partner (contatti, azioni, utenti, vendite…): correggere, spostare, cancellare, importare.
- Qualsiasi cosa che possa far funzionare diversamente l'app online.

**Sempre**
- Ogni cambio di struttura è un file in `supabase/migrations/`, anche le aggiunte.
- Prima di una modifica approvata: copia dei dati che si toccano.
- Le modifiche approvate che servono solo alla versione nuova si applicano **al rilascio**, subito prima della pubblicazione (§ 5).
- Nel dubbio se è un'aggiunta o una modifica: è una modifica → si chiede.
- **Tabelle nuove e permessi (dal 30/10/2026):** Supabase non dà più da solo l'accesso alle tabelle nuove dello schema `public`; senza un `GRANT` esplicito l'app riceve «permission denied». Ogni migrazione che crea una tabella contiene quindi anche i suoi `GRANT`, insieme a RLS e alle sue regole: di norma `grant select, insert, update, delete on public.<tabella> to authenticated, service_role;` — `anon` solo se serve davvero a chi non è ancora entrato (e allora lo si dice a Ignazio). Vale anche per i campi e le funzioni nuove che hanno bisogno di permessi (`grant execute … to authenticated`). **Funzioni nuove (dal 03/10/2026, nota Fondamenta 005):** Supabase dà il permesso di eseguire una funzione nuova direttamente ai ruoli `anon`, `authenticated` e `service_role`, non tramite `public`: il solo `revoke … from public` lascia `anon`. Ogni funzione `security definer` nuova si chiude con `revoke execute on function public.<f>(…) from public, anon;` e si apre con `grant execute … to authenticated` (e `service_role` se serve al cron o alla funzione online); dentro, controlla chi chiama (`utente_corrente()`, `is_admin()` o `auth.uid() is not null`).

## 5. 🔒 Niente online: il rilascio unico
> **⚠️ Dal 20/12/2026 (decisione di Ignazio): si lavora e si pubblica dal Progetto «mb21» su claude.ai/code.** Il Progetto costruisce su un ramo, fa controllare il lavoro a un altro Claude e pubblica **solo al «sì» di Ignazio** per quel lavoro. I passi sono in **`docs/progetto_mb21.md`**, da leggere prima di cominciare. Pubblica **uno solo**: le sessioni sul Mac, Regia compresa, non costruiscono, non pubblicano e non applicano migrazioni, salvo che Ignazio lo chieda in chat. Prima di leggere il codice sul Mac: `git pull --ff-only`. Dove qui sotto e nel § 7 si legge «Regia» o «Rilascio», vale il Progetto; i messaggi tra sessioni («Rilascia») non servono più. Il resto delle regole non cambia.

- **Ogni sessione e ogni agente lavora a sé stante**, sul proprio titolo. **Pubblica soltanto la sessione «Rilascio»** (detta anche «Regia»; quella che Ignazio indica con questo nome); tutte le altre non pubblicano e non rilasciano mai nulla. Dal 03/10/2026 la Regia fa **solo audit e rilasci**: legge l'app zona per zona e scrive in Evernote (§ 7) quello che trova, senza correggere; le correzioni le fa la sessione del titolo, dopo l'ok di Ignazio. Vietati alle altre: `git push`, qualsiasi comando `gh` che crea o cambia repo, Pages o release, qualsiasi deploy, `APP_VERSION` e `?v=`, modifiche al database in attesa di rilascio.
- Si salva **solo in locale**: commit su `main`, aggiungendo **per nome** solo i propri file (mai `git add -A` né `git add .`). In un file toccato anche da altre sessioni (`index.html`, `STRUTTURA.md`, `CANTIERI.md`…) si salvano solo i propri pezzi (`git diff <file>` in una patch, si tolgono i pezzi degli altri, `git apply --cached`, poi `git diff --cached` per ricontrollare). Vedi `LEZIONI.md` L13.
- **Il rilascio lo decide Ignazio** con la parola «rilascia», detta alla sessione «Rilascio». Se la parola arriva a un'altra sessione, questa non rilascia e lo dice a Ignazio.
- **Messaggio diretto alla Regia (dal 05/10/2026, decisione di Ignazio):** le sessioni aperte sulla stessa cartella si vedono per nome (`ListAgents`) e si scrivono (`SendMessage`). **Ogni commit da pubblicare passa dalla Regia:** a fine lavoro la sessione manda a «Regia [Metodo e Rilascio]» un messaggio «Rilascia» con: ora, commit, migrazioni da applicare e in che ordine, funzioni online da pubblicare, note Evernote da spuntare, prove da fare sul telefono, file modificati che non sono suoi. La Regia controlla (passi 1-2), fa a Ignazio **un sunto per ramo** di quello che esce e pubblica **solo al suo «sì»**: il messaggio di una sessione non vale come «rilascia» di Ignazio. Passi:
  1. controlla che le altre sessioni abbiano salvato tutto (se no, lo dice e aspetta);
  2. rifà le prove di tutto quello che esce;
  3. applica le modifiche al database approvate e in attesa (§ 4);
  4. mette `APP_VERSION` e i `?v=` con l'ora di adesso (§ 9);
  5. pubblica (`git push` su `origin/main`), controlla il sito e fa il resoconto;
  6. **copia privata di `~/Progetto MB21/mb21-import`** (dal 05/10/2026, archivio GitHub **privato** `IgnazioF321621/mb21-import`, solo la parte senza nomi di clienti): copia la memoria delle sessioni in `~/Progetto MB21/mb21-import/memoria-sessioni/` (`rsync -a --delete <cartella memory>/ memoria-sessioni/`), controlla che nei file nuovi non ci siano email, telefoni, chiavi o nomi di partner (`grep`), salva un commit lì e fa `git -C ~/"Progetto MB21"/mb21-import push`. Mai spingere i CSV, la foto dei codici o `prodotti/` (sono già fuori dalla storia per `.gitignore`);
  7. **spunta in Evernote** (dal 05/10/2026): mette «✅» alle note dei lavori usciti con questo rilascio (quelle elencate nel messaggio «Rilascia» delle sessioni), con in fondo data e versione (§ 7).
- Se il lavoro di una sessione ha bisogno di un pezzo non salvato di un'altra, non lo si prende: lo si dice a Ignazio.

## 6. Non rompere quello che funziona
- Si cambia una parte che già funziona **solo se la nota del lavoro lo chiede**. Se per farla bisogna toccare un'altra parte che funziona → ci si ferma e si chiede.
- Prima e dopo ogni modifica si prova anche quello che c'era: stessa schermata, stessi dati, stesso risultato.
- Repo di riferimento **in sola lettura**: `benessere-forma` (Zona Tracker, pattern collaudati da riusare), `mb21-segni-vitali`, `mb21-libri-export`, Griglia PM.

## 7. 📌 La lista dei lavori: Evernote, spazio «MB21»
> **⚠️ Dal 20/12/2026 (Ignazio): per i lavori non si usa più Evernote.** Niente note, numeri né ✅: la traccia è la pull request (`docs/progetto_mb21.md`). I taccuini «MB - …» restano come archivio da leggere. Quello che segue vale solo se Ignazio decide di tornare a quel metodo.

Dal 02/10/2026 la lista dei lavori **non sta più nell'app** (MB Plan → «MB Project»: cancellato dall'app il 02/10/2026, con copia delle 83 righe in `~/evernote/copie/2026-10-02/`): sta in **Evernote, spazio «MB21»**, con lo stesso metodo di Zona Tracker. Serve a Ignazio per avere **un flusso di lavoro solo**, senza saltare da un cantiere all'altro. La nota **«000 · Leggimi: come funziona questa lista»** (taccuino «MB - Regia [Metodo e Rilascio] - Sonnet») spiega tutto: si legge per prima.
- **Com'è fatta:** un taccuino per titolo, tutti col prefisso «MB - » e, in coda al nome, **il modello di Claude Code da usare** in quella sessione (dal 03/10/2026, scelta di Ignazio): il taccuino della Regia si chiama **«MB - Regia [Metodo e Rilascio] - Sonnet»** (Sonnet 5.5 basta per i rilasci, Fable si rimette solo per un rilascio difficile) — Fondamenta e Backup · Fable — Azioni · Fable — Avvisi · Opus 5.5 — Admin e Controlli · Opus 5.5 — Partner · Sonnet 5.5 — Pagine e Grafica · Sonnet 5.5 — Training · Sonnet 5.5 — Evernote in MB21 · Sonnet 5.5 — YesApp · Sonnet 5.5. Fable ha un limite settimanale suo: si usa solo dove è scritto. Dentro, **una nota per lavoro**. I titoli piccoli sono compattati (Check, Coach, Dashboard, Lista Nomi, Mappa, Plan, Profilo, Report, Scheda Contatto → «Pagine e Grafica»; Coach anche in «Azioni»). Un taccuino nuovo solo se lo chiede Ignazio, sempre con «MB - ». Con Ignazio si usa il titolo; i numeri dei cantieri restano solo in `CANTIERI.md` e nei commit.
- **Ordine:** il numero in testa al titolo della nota (010, 020… a passi di 10, così un lavoro nuovo si inserisce in mezzo: 015) dice l'importanza, più basso = prima. Il prossimo lavoro di un titolo è il numero più basso **senza ✅**. Tra i titoli l'importanza non conta: se Ignazio chiede «cosa facciamo adesso?» senza un titolo, si guardano le prime note aperte dei taccuini e si propone quale fare.
- **Leggere:** `search_notebooks` con «MB -» per trovare il taccuino, poi `search_notes` con `nbGuid:"<id>"` ordinato per titolo; `get_note` per il testo.
- **Scrivere:** quando Ignazio dice «promemoria MB» (col dettato può uscire «pro memoria», «MB-up», «MB App», «MB Project») e per le **proposte di Claude** (un lavoro che serve, un difetto visto, un passo che manca): subito, senza chiedere «la metto?», una **nota nuova** nel taccuino giusto, al suo posto nell'ordine (`create_note` + `edit_note`). Ogni nota dice: cosa serve o cosa non va · cosa si propone · per chi · con quali note si collega · la prova (file e riga, con la data) · quanto è sicuro. Dopo, una riga sola a Ignazio, sempre, anche in modalità autonoma: «📌 In MB - Training, al 2° posto su 4: perché…»; se il lavoro è visto da una sessione di un altro titolo, anche da dove: «Visto lavorando su Evernote: 📌 In MB - Azioni, al 3° posto su 7: perché…». Nei taccuini degli altri si creano note, non si modificano quelle esistenti. Niente commit: sono note, non codice. **Dal 05/10/2026 (Ignazio):** un lavoro trovato per un altro ramo si scrive in Evernote **e** si manda con un messaggio diretto alla sessione di quel ramo, se è aperta (`ListAgents` → `SendMessage`, nome del taccuino senza «MB - »: «Azioni», «Pagine e Grafica»…), con titolo e numero della nota; a Ignazio sempre la riga di spiegazione. Se la sessione non è aperta, basta la nota: la trova quando parte (la nota è l'unica lista; il messaggio è solo un avviso).
- **Spuntare (dal 05/10/2026, decisione di Ignazio): lo fa solo la Regia, al rilascio.** Le altre sessioni non mettono ✅: a fine lavoro scrivono in fondo alla nota la riga «Pronto per il rilascio · data · commit» e nel messaggio «Rilascia» elencano le note da spuntare. La Regia, dopo che il rilascio è online e verificato, mette «✅» davanti al titolo (`edit_note` con `title`) e in fondo una riga con data e versione pubblicata. Le note fatte restano nel loro taccuino. Un lavoro approvato da Ignazio ma che non passa da un rilascio (solo note, solo database, solo documenti) lo spunta sempre la Regia, quando Ignazio dice «ok» o «fatto».
- **Regole di Evernote** (da `~/evernote/CLAUDE.md`): **mai cancellare** (il connettore non può: si marca `ZZELIMINA` all'inizio del titolo e cancella Ignazio); **mai aprire note nella finestra di Ignazio** (niente link `evernote:///view`: usa l'AI di Evernote sulla nota aperta); non toccare note modificate negli ultimi 30 minuti, **tranne nei taccuini «MB - …» e «ZT - …»: lì scrive solo Claude Code, Ignazio non ci scrive e non ci usa l'AI di Evernote, quindi si scrive e si spunta subito (Ignazio 24/10/2026)**; non toccare «Termini e Definizioni (N21 +Libri)» e «T&D — Log routine» (la routine delle 22) né i taccuini dello spazio «BSM N21» (li usa l'app).
- Funziona solo da Claude Code su questa cartella (serve il collegamento a Evernote).

## 8. Subagenti
- Seguono queste stesse regole e lavorano **solo sul titolo della sessione** che li ha lanciati.
- Leggono, cercano, provano, rivedono, propongono modifiche ai file. **Non** fanno commit, **non** scrivono nel database, **non** spuntano la lista dei lavori (§ 7): lo fa solo la sessione principale, dopo aver controllato il loro lavoro.

## 9. Regole tecniche
- `APP_VERSION` in `index.html`, formato `AAAA.MM.GG · HH:MM` (ora di Roma), insieme al `?v=AAAAMMGGHHMM` degli `<script src="….js?v=…">` (stesse cifre, altrimenti il telefono tiene gli script vecchi). **Li mette solo il rilascio.** **E con loro il nome della cache in `sw.js`** (dal 07/10/2026, Ignazio, nota Fondamenta 032): `const CACHE = 'mb21-v' + le stesse cifre AAAAMMGGHHMM`; se il nome non cambia, i telefoni tengono le copie vecchie degli script e, con la rete che va e viene, possono mischiare pagina nuova e script vecchio («X is not a function» su un telefono solo).
- `STRUTTURA.md` si aggiorna a ogni modifica di schema o logica, nello stesso commit.
- Lavori aperti/chiusi in `CANTIERI.md`; lezioni apprese in `LEZIONI.md`.
- Branch unico: `main`. GitHub Pages pubblica da `main` / root (solo al rilascio).
- **Novità per i partner sospese** (dal 22/09): non si aggiungono righe a `novita.js` finché Ignazio non lo chiede.

## 11. 💶 Costo zero
MB21 e Zona Tracker sono due progetti nella stessa organizzazione Supabase, **piano gratuito**, e i limiti (traffico, database, spazio dei file, registri) si contano insieme. Regola di Ignazio: **costo zero, nessun piano a pagamento senza una sua decisione esplicita.** Se un lavoro richiede un piano a pagamento o avvicina un limite gratuito (letture ripetute a ogni apertura, funzioni che girano spesso, file pesanti, registri molto dettagliati), ci si ferma e si chiede a Ignazio.

## 10. Resoconto a 6 punti
In modalità B uno solo, a fine titolo; in modalità A dopo ogni modifica.
1. **File** toccati
2. **Cosa è cambiato** (in parole semplici) e note spuntate in Evernote (§ 7)
3. **Commit** locali su `main`
4. **Database:** aggiunte fatte · modifiche in attesa di «ok» o di rilascio
5. **Pubblicazione:** non fatta, in attesa del rilascio (al rilascio: fatta, e quando si vede online)
6. **Domanda aperta** per Ignazio (se c'è): **una sola**, la più importante (§ 0); le altre in una nota Evernote, da fare una alla volta
