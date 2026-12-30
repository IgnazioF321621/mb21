// MB21 · la pagina Training: solo definizioni. Una voce della barra in basso, «Training», accesa per tutti dal 24/09
// sera (l'interruttore TRAINING_VISIBILE è in index.html).
// Tre parti (cantiere 45, Ignazio 24/09: le flashcard «come si studia all'università» più Duolingo, «un percorso di crescita che va verso
// l'alto: man mano si apre e questo permette anche visivamente di capire che si sta salendo»):
//   Impara  — la scala dei sette livelli, dal Nuovo in basso al Platino in cima; dentro il livello aperto i percorsi (Contattare…),
//             ognuno con le sue carte nuove e il test finale con le stelle.
//   Ripassa — le carte che tornano oggi (cinque scatole: domani, 3 giorni… 1 mese) e quelle delle obiezioni capitate davvero nelle chat
//             del coach; tutti i temi insieme, 5 minuti.
//   Studia  — il catalogo del cantiere 42: i capitoli del Manuale di Avvio, le tracce del BSM con i loro appunti, i libri (per ora
//             niente fuori dal BSM: Ignazio 24/09 sera).
// I progressi sono nel database, ognuno i suoi (training_carte, training_giorni, training_test); le carte e il catalogo nell'archivio
// privato (coach_batterie: «carte_<percorso>» e «training»), la biblioteca in materiali. La logica è in training.js (MB21Training);
// lo stile .trn-* e TRAINING_VISIBILE sono in index.html.
const TRN = {
  vista: 'impara',
  mazzi: null, stati: {}, giorni: [], test: [], segnali: {}, nonSalvato: false,          // allenarsi
  voci: null, cat: null, settore: null, cerca: '', tutte: {},                            // studiare
  dopo: null,   // 'medaglie': appena aperto, «Le tue medaglie» (dalla riga «Il mio Training» del Profilo)
};
const TRN_PRIME = 6;   // in un elenco lungo del catalogo si vedono le prime 6, poi «Mostra tutte»
const TRN_ICONA = { manuale: 'file', traccia: 'audio', libro: 'libro', sito: 'collega' };
const TRN_ORDINE = ['manuale', 'traccia', 'libro'];   // in «Per approfondire»: prima il manuale, poi le tracce, poi i libri
const TRN_LIBRI = 'var(--testo-soft)';   // il colore di «Libri» (il grigio di sempre: --cat-ex dalla nota Pagine 157 è ruggine)
const trnOggi = () => MB21Coda.oggiRoma();
// Nota Pagine 085 (Ignazio 24/10: «tutto quello che io vedo, fallo vedere anche [alla partner che resta], e vale per tutto il training»): conversazioni,
// Allenamento a coppia, Allenati a voce, Test d'ingresso, percorsi in prova, «Le prove del role play» (ognuno le sue, l'Admin tutte) e «Correggi questa
// carta» sono di tutti quelli che entrano, senza «⚠️ Per ora lo vedi solo tu». Per le prove e le correzioni servono le regole di accesso della migrazione
// 20261024192500 (training_prove_rp: le proprie; training_correzioni: mandare le proprie), applicata prima del codice. Resta spenta per tutti «Dove sei».

// ── Carte e catalogo nel telefono (nota Pagine 084, punto 5, Ignazio 24/10) ──
// I mazzi (coach_batterie «carte_…», 33 righe) e il catalogo («training») pesano circa 1,3 MB e si riscaricavano a ogni riapertura dell'app. Ora stanno
// nel telefono (Cache Storage «mb21-training»; la svuota anche ogni versione nuova dell'app, sw.js) e all'apertura del Training si legge solo la data
// dell'ultimo cambio di ogni riga (`aggiornata_il`): si riscaricano soltanto le righe nuove o cambiate. Ogni 7 giorni comunque tutto da capo (se una
// correzione non avesse toccato la data). Dopo «Correggi questa carta» (Admin) la copia si svuota: la volta dopo si rilegge tutto. Senza Cache Storage
// (o se non risponde) si legge tutto, come prima. ⚠️ Chi corregge un mazzo nel database mette `aggiornata_il = now()`.
const TRN_COPIA = { nome: 'mb21-training', chiave: './__mb21_training_archivio.json', durata: 7 * 86400000 };
async function trnLeggiCopia() {
  try {
    if (typeof caches === 'undefined') return null;
    const r = await (await caches.open(TRN_COPIA.nome)).match(TRN_COPIA.chiave);
    return r ? await r.json() : null;
  } catch (e) { return null; }
}
async function trnSalvaCopia(copia) {
  try {
    if (typeof caches === 'undefined') return;
    await (await caches.open(TRN_COPIA.nome)).put(TRN_COPIA.chiave, new Response(JSON.stringify(copia), { headers: { 'Content-Type': 'application/json' } }));
  } catch (e) { /* niente copia: la prossima volta si legge dalla rete */ }
}
async function trnSvuotaCopia() {
  try { if (typeof caches !== 'undefined') await caches.delete(TRN_COPIA.nome); } catch (e) { /* si riprova con la durata */ }
}
// { mazzi, catalogo }: dalla copia, con le righe nuove o cambiate prese dalla rete; null se la rete non risponde. I mazzi restano nell'ordine
// in cui li dà il database, come prima
async function trnArchivio() {
  const indice = await dbq('training: date dell\'archivio', supa.from('coach_batterie').select('situazione, aggiornata_il').or('situazione.like.carte_*,situazione.eq.training'));
  if (indice.error) return null;
  const copia = await trnLeggiCopia();
  const valida = !!(copia && copia.righe && Date.now() - (copia.salvata || 0) < TRN_COPIA.durata), vecchie = valida ? copia.righe : {};
  const elenco = indice.data || [];
  const daScaricare = elenco.filter(x => !vecchie[x.situazione] || vecchie[x.situazione].aggiornata_il !== x.aggiornata_il).map(x => x.situazione);
  const righe = {};
  if (daScaricare.length) {
    const r = await dbq('training: archivio cambiato', supa.from('coach_batterie').select('situazione, batteria, aggiornata_il').in('situazione', daScaricare));
    if (r.error) return null;
    for (const x of r.data || []) righe[x.situazione] = { aggiornata_il: x.aggiornata_il, batteria: x.batteria };
  }
  for (const x of elenco) if (!righe[x.situazione] && vecchie[x.situazione]) righe[x.situazione] = vecchie[x.situazione];
  if (daScaricare.length || Object.keys(vecchie).length !== Object.keys(righe).length) await trnSalvaCopia({ salvata: valida ? copia.salvata : Date.now(), righe });
  return { mazzi: elenco.filter(x => x.situazione.startsWith('carte_') && righe[x.situazione]).map(x => righe[x.situazione].batteria),
    catalogo: righe.training ? righe.training.batteria : null };
}

// Nota Admin 006 (Ignazio 30/10/2026): con il Partner Select su un altro partner l'Admin vede il Training di quel partner (carte, giorni, test, fascia):
// le letture usano `trnDi()`; le risposte, i test e la fascia restano di chi è entrato (trnSoloGuardo: mai scritti al posto suo).
const trnDi = () => (typeof visto === 'function' && visto() && !vediTutti() ? visto().id : ST.utente && ST.utente.id);
const trnSoloGuardo = () => typeof guardoAltri === 'function' && guardoAltri();
function trnAvvisoSoloGuardo() { mostraToast(`Stai guardando il Training di ${nomeProprio()}: qui si guarda soltanto`); }
async function apriTraining() {
  app.innerHTML = `<h1>${ic('crescita')} Training</h1><div class="vuoto">Carico…</div>`;
  const io = trnDi(), oggi = trnOggi();
  MB21Training.inProva(true);   // 28/09: i percorsi in prova (solo_admin), anche nei conti dei livelli; dal 24/10 (nota 085) li vedono tutti
  const [mat, archivio, carte, giorni, test, azioni] = await Promise.all([
    TRN.voci ? null : dbq('biblioteca', supa.from('materiali').select('id, tipo, titolo, autore, argomenti, minuti, riassunto, punti_chiave, link, pack_id, solo_n21, fuori_catalogo')),
    TRN.cat && TRN.mazzi ? { catalogo: TRN.cat, mazzi: TRN.mazzi } : trnArchivio(),   // nota 084: carte e catalogo dal telefono, se non sono cambiati
    dbq('training: carte', supa.from('training_carte').select('carta, scatola, prossima, giuste, sbagliate, risposta_il').eq('user_id', io)),
    dbq('training: giorni', supa.from('training_giorni').select('giorno, carte').eq('user_id', io).gte('giorno', MB21Training.piuGiorni(oggi, -400))),
    dbq('training: test', supa.from('training_test').select('percorso, giuste, totale, fatto_il').eq('user_id', io).order('fatto_il')),
    // le obiezioni capitate davvero: dalle chat del coach di chi si allena (l'Admin legge le azioni di tutti: qui solo le sue)
    dbq('training: obiezioni', supa.from('azioni').select('tipo_azione, modalita, esito, riflessione, inizio, creato_il, contatti(categoria)')
      .eq('user_id', io).not('riflessione', 'is', null).order('creato_il', { ascending: false }).limit(300)),
  ]);
  const cat = archivio && archivio.catalogo;
  if ((mat && mat.error) || !cat || carte.error || giorni.error || test.error) {
    app.innerHTML = `<h1>${ic('crescita')} Training</h1><div class="avviso">Non riesco a caricare il Training: controlla la connessione e riprova.</div>${versione()}`;
    return;
  }
  if (mat) TRN.voci = MB21Training.carte(mat.data || [], cat);
  TRN.cat = cat;
  TRN.mazzi = archivio.mazzi.filter(m => m && m.percorso && Array.isArray(m.carte));
  TRN.stati = Object.fromEntries((carte.data || []).map(r => [r.carta, r]));
  TRN.giorni = giorni.data || [];
  TRN.test = test.data || [];
  TRN.segnali = azioni.error ? {} : MB21Training.segnali(azioni.data || [], TRN.mazzi);
  if (!TRN.settore) TRN.settore = TRN.cat.settori[0].nome;
  // v5, secondo giro (nota Pagine 098, Ignazio 26/10, «sì»): il Training si apre su Ripassa se oggi ci sono carte da ripassare, se no su Impara (chi è
  // nuovo non trova una pagina vuota)
  if (trnV5()) TRN.vista = MB21Training.daRipassare(TRN.mazzi, TRN.stati, oggi, TRN.segnali, 1).length ? 'ripassa' : 'impara';
  disegnaTraining();
  if (TRN.dopo === 'medaglie') { TRN.dopo = null; trnMedaglie(); }
  if (TRN.dopo === 'ripasso') { TRN.dopo = null; if (MB21Training.daRipassare(TRN.mazzi, TRN.stati, oggi, TRN.segnali, 1).length) trnRipassoDiOggi(); }   // v5: dal riquadro di «Oggi», dritti nel ripasso
}

const trnV5 = () => typeof OGGI_V5 !== 'undefined' && OGGI_V5 && typeof testaTrainingV5 === 'function';
function disegnaTraining() {
  const oggi = trnOggi();
  const fila = MB21Training.giorniDiFila(TRN.giorni.map(g => g.giorno), oggi);
  const sc = MB21Training.scala(TRN.mazzi, TRN.stati, TRN.test, oggi);
  const rip = MB21Training.daRipassare(TRN.mazzi, TRN.stati, oggi, TRN.segnali);
  const med = MB21Training.medaglie(TRN.test, TRN.giorni.map(g => g.giorno));
  const nome = primoNome(ST.utente && (ST.utente.nome || ST.utente.nome_cognome));
  // nota Pagine 084, punto 6 (Ignazio 24/10, «sì»): in testata via il numero delle stelle (stanno già in «Le tue medaglie», con medaglie e record);
  // i giorni di fila aprono «Le tue medaglie», come la medaglia; «Come funziona» resta nel suo link
  // nota Pagine 084, punto 1 (Ignazio 24/10): il ripasso è di 15 carte per volta (RIPASSO), non tutto l'arretrato: anche il numero della scheda dice al massimo 15
  const v5 = trnV5();
  const ripassa = ['ripassa', 'Ripassa' + (rip.length ? `<span class="trn-num">${Math.min(rip.length, MB21Training.RIPASSO)}</span>` : '')];
  // v5 (nota 098): Ripassa per prima, poi Impara e Studia; in Ripassa, sotto il riquadro grande, «Dove sei arrivato»
  const schede = v5 ? [ripassa, ['impara', 'Impara'], ['studia', 'Studia']] : [['impara', 'Impara'], ripassa, ['studia', 'Studia']];
  const corpo = TRN.vista === 'ripassa' ? trnRipassa(rip, oggi) + (v5 ? trnDoveArrivato(sc) : '') : TRN.vista === 'studia' ? trnStudia() : trnScala(sc);
  const conti = `<button class="trn-conto fila${fila.oggi ? ' acceso' : ''}" data-medaglie title="Giorni di allenamento di fila: le tue medaglie">${ic('fiamma')} ${fila.n}</button>
      <button class="trn-conto medaglie" data-medaglie title="Le tue medaglie">${ic('medaglia')} ${med.totale}</button>`;
  const tabSchede = `<div class="trn-schede">${schede.map(([k, t]) => `<button data-vista="${k}" class="${TRN.vista === k ? 'scelta' : ''}">${t}</button>`).join('')}</div>`;
  // v5 (nota 095, Regia 25/10 sera): la testata viola (testaTrainingV5, pagina-oggi.js) con dentro gli stessi tasti (giorni di fila e medaglie, Ripassa · Impara · Studia)
  app.innerHTML = (v5 ? testaTrainingV5(nome ? 'Ciao ' + nome : 'Allenati', conti, tabSchede) : `<h1>${ic('crescita')} Training</h1>
    <div class="trn-ciao"><b>${nome ? 'Ciao ' + esc(nome) : 'Allenati'}</b>
      ${conti}</div>`) + `
    <button class="trn-come" data-come>${ic('info', 18)} Come funziona</button>
    ${trnTutteLeConversazioni().length ? `<button class="trn-riga" data-telefonata style="--col:var(--gr-crescita)"><span class="trn-tondo">${ic('chiamata', 20)}</span>
      <div><b>Conversazione di prova</b><small>Telefonata o incontro: scegli chi hai davanti e rispondi; se sbagli troppo, si irrigidisce e chiude.</small></div><span class="trn-freccia">›</span></button>` : ''}
    ${trnTutteLeConversazioni().length ? `<button class="trn-riga" data-coppia style="--col:var(--gr-crescita)"><span class="trn-tondo">${ic('squadra', 20)}</span>
      <div><b>Allenamento a coppia</b><small>Con il tuo sponsor o il tuo upline, di persona o al telefono: uno ascolta, l'altro risponde, poi vi scambiate.</small></div><span class="trn-freccia">›</span></button>` : ''}
    ${trnTutteLeConversazioni().length ? `<button class="trn-riga" data-voce style="--col:var(--gr-crescita)"><span class="trn-tondo">${ic('audio', 20)}</span>
      <div><b>Allenati a voce</b><small>Col cronometro: uno spunto da dire con parole tue e un'obiezione a sorpresa, in 3, 5 o 10 minuti.</small></div><span class="trn-freccia">›</span></button>` : ''}
    ${trnTutteLeConversazioni().length ? `<button class="trn-riga" data-proverp style="--col:var(--gr-crescita)"><span class="trn-tondo">${ic('report', 20)}</span>
      <div><b>Le prove del role play</b><small>Quante telefonate, quante arrivano in fondo, dove si sbaglia di più.</small></div><span class="trn-freccia">›</span></button>` : ''}
    <button class="trn-riga" data-ingresso style="--col:var(--gr-crescita)"><span class="trn-tondo">${ic('obiettivi', 20)}</span>
      <div><b>Test d'ingresso</b><small>Sei già avanti? Supera i test dei livelli che conosci e parti dal tuo, senza rifare tutte le carte.</small></div><span class="trn-freccia">›</span></button>
    ${DOVE_SEI_VISIBILE ? `<button class="trn-riga" data-dovesei style="--col:var(--gr-crescita)"><span class="trn-tondo">${ic('obiettivi', 20)}</span>
      <div><b>Dove sei, dove vuoi andare</b><small>Scegli quanto vuoi guadagnare: vedi i tuoi numeri, cosa manca e cosa studiare.</small></div><span class="trn-freccia">›</span></button>` : ''}
    ${fila.n && !fila.oggi ? `<button class="trn-fila-oggi" id="trn-fila-via">${ic('fiamma')}<span>${fila.n === 1 ? 'Ieri hai fatto allenamento' : `${fila.n} giorni di fila`}: bastano 5 minuti oggi per non fermarti.</span><span class="trn-freccia">›</span></button>` : ''}
    ${v5 ? '' : tabSchede}
    <div id="trn-corpo">${corpo}</div>${versione()}`;
  if (v5) collegaTestaTrainingV5();
  app.querySelectorAll('[data-vista]').forEach(b => b.onclick = () => { TRN.vista = b.dataset.vista; disegnaTraining(); window.scrollTo({ top: 0 }); });
  // nota Pagine 084, punto 2 (Ignazio 24/10): «N giorni di fila: bastano 5 minuti oggi…» è il tasto che avvia il ripasso delle 15 carte (lo stesso di
  // «Inizia il ripasso»); senza carte da ripassare porta a Impara, dove ci sono quelle nuove
  const fila5 = document.getElementById('trn-fila-via');
  if (fila5) fila5.onclick = () => (rip.length ? trnRipassoDiOggi() : (TRN.vista = 'impara', disegnaTraining()));
  app.querySelectorAll('[data-come]').forEach(b => b.onclick = trnComeFunziona);
  app.querySelectorAll('[data-medaglie]').forEach(b => b.onclick = trnMedaglie);
  app.querySelectorAll('[data-telefonata]').forEach(b => b.onclick = trnScegliConversazione);
  app.querySelectorAll('[data-coppia]').forEach(b => b.onclick = trnCoppia);
  app.querySelectorAll('[data-voce]').forEach(b => b.onclick = trnAllenatiAVoce);
  app.querySelectorAll('[data-proverp]').forEach(b => b.onclick = trnProveRp);
  app.querySelectorAll('[data-dovesei]').forEach(b => b.onclick = trnDoveSei);
  app.querySelectorAll('[data-ingresso]').forEach(b => b.onclick = trnTestIngresso);
  // la prima volta che si apre il Training (su questo telefono) la spiegazione si apre da sola, una volta (non se si arriva dal Profilo
  // per vedere le medaglie: allora aspetta la volta dopo)
  let spiegato = true;
  if (!TRN.dopo) try { spiegato = !!localStorage.getItem(TRN_SPIEGATO); if (!spiegato) localStorage.setItem(TRN_SPIEGATO, '1'); } catch (e) {}
  if (!spiegato) trnComeFunziona();
  if (TRN.vista === 'impara') {
    app.querySelectorAll('[data-percorso]').forEach(b => b.onclick = () => trnApriPercorso(b.dataset.percorso));
    app.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => { const m = TRN.mazzi.find(x => x.percorso.id === b.dataset.rp); if (m) trnConversazione(trnConversazioniQui(m)); });
    // si parte da dove sei: la scala si apre in basso, sul percorso di adesso, e sopra si vede fin dove si può salire
    const qui = app.querySelector('.trn-nodo.qui') || app.querySelector('.trn-gradino.qui');
    if (qui) qui.scrollIntoView({ block: 'center' });
  } else if (TRN.vista === 'ripassa') {
    const via = document.getElementById('trn-via-ripasso');
    if (via) via.onclick = trnRipassoDiOggi;
    app.querySelectorAll('[data-dove-arrivato]').forEach(b => b.onclick = () => { TRN.vista = 'impara'; disegnaTraining(); });   // in Impara, sul percorso di adesso
  } else trnCollegaStudia();
}

// Il ripasso di oggi: le prime 15 carte da ripassare (RIPASSO); finite queste, se ce ne sono altre, la scheda Ripassa propone le 15 dopo
function trnRipassoDiOggi() {
  trnSessione(MB21Training.daRipassare(TRN.mazzi, TRN.stati, trnOggi(), TRN.segnali, MB21Training.RIPASSO).map(x => x.carta), 'ripassa', 'Ripasso di oggi');
}

// «Come funziona» (Ignazio 25/09, il testo è suo): le regole del Training in poche righe. Si apre dal bottone in alto, dalla fiammella e
// dalle stelle, e da sola la prima volta. I numeri vengono da MB21Training, così la spiegazione resta uguale alle regole vere.
const TRN_SPIEGATO = 'mb21-training-spiegato';
function trnComeFunziona() {
  const T = MB21Training, sc = T.SCATOLE;
  const parti = [
    ['crescita', 'Sali di livello', 'Sette livelli, da Nuovo a Platino: si parte dal basso. Il livello sopra si apre quando superi i test di tutti i percorsi del livello attuale.'],
    ['mappa', 'I percorsi', 'Dentro un livello si aprono uno dopo l\'altro: il successivo quando hai visto tutte le carte di quello prima. «Sei qui» ti dice da dove continuare.'],
    ['lampo', 'Impara', `${T.LEZIONE} carte nuove alla volta, di tre tipi: una scena con 3 risposte, una frase da completare (scegli quella giusta tra 4), un vero o falso. Occhio ai trabocchetti.`],
    ['aggiorna', 'Ripassa', `Ogni carta torna quando serve: se la sai torna dopo ${sc.slice(0, -1).join(', ')} e ${sc[sc.length - 1]} giorni, se sbagli torna domani. `
      + 'Una carta la sai quando la indovini tre volte di fila, in giorni diversi. Se, in una chat con il coach dopo un\'azione o un appuntamento, segni un\'obiezione, '
      + 'la relativa carta torna il giorno dopo. Bastano 5 minuti al giorno.'],
    ['obiettivi', 'Il test', `Si apre quando sai ${Math.round(T.PER_IL_TEST * 10)} carte su 10 del percorso. Sono ${T.TEST} domande, almeno ${T.TRABOCCHETTI} a trabocchetto, senza aiuti. `
      + 'Dal 70% il percorso è superato. Le stelle: una dal 70%, due dall\'80%, tre con 10 su 10. Puoi rifarlo per migliorare.'],
    ['stella', 'I premi', 'La fiammella dei giorni di fila è in alto, accanto al tuo nome; le stelle dei test le trovi in «Le tue medaglie». Un percorso diventa verde quando superi il test, un livello quando superi tutti i suoi percorsi. '
      + `Ogni percorso superato ti dà la sua medaglia, e così ogni livello e i giorni di fila (${T.TRAGUARDI.slice(0, -1).join(', ')} e ${T.TRAGUARDI[T.TRAGUARDI.length - 1]}): le trovi toccando la medaglia in alto, e nel Profilo.`],
    ['libro', 'Studia', 'Il Manuale di Avvio, le tracce del BSM e i libri. Ogni carta dice da dove viene: tocca la fonte e la ritrovi.'],
  ];
  document.querySelectorAll('.trn-come-foglio').forEach(f => f.parentNode.remove());
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto trn-foglio trn-come-foglio" style="--col:var(--gr-crescita)">${trnTesta('info', 'Training', 'Come funziona')}
    <div class="trn-foglio-corpo">${parti.map(([i, t, x]) => `<div class="trn-come-parte"><span class="trn-tondo">${ic(i, 20)}</span><div><b>${esc(t)}</b><p>${esc(x)}</p></div></div>`).join('')}
      <button class="primario trn-via" id="trn-capito">Ho capito</button></div></div>`;
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  velo.querySelector('.trn-x').onclick = chiudi;
  velo.querySelector('#trn-capito').onclick = chiudi;
}

// «Le tue medaglie» (Ignazio 25/09): livello per livello, quelle prese a colori con le stelle e la data, quelle da prendere in grigio; in
// fondo i traguardi dei giorni di fila. Si apre dalla medaglia in alto e dalla riga «Il mio Training» del Profilo.
const trnData = x => new Date(/^\d{4}-\d\d-\d\d$/.test(x) ? x + 'T12:00:00Z' : x).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', timeZone: 'Europe/Rome' });
function trnMedaglie() {
  const T = MB21Training, m = T.medaglie(TRN.test, TRN.giorni.map(g => g.giorno));
  const riga = (presa, titolo, sotto, stelle = '') => `<div class="trn-med${presa ? ' presa' : ''}"><span class="trn-med-tondo">${ic('medaglia', 22)}</span>
    <div><b>${esc(titolo)}</b><small>${stelle}${esc(sotto)}</small></div></div>`;
  const livelli = T.livelliVisibili().map(l => {
    const lv = m.livelli.find(x => x.nome === l.nome);
    return `<h4>${esc(l.nome)}${lv ? ` <span class="trn-badge">superato il ${trnData(lv.quando)}</span>` : ''}</h4>` + l.percorsi.map(p => {
      const x = m.percorsi.find(y => y.id === p.id);
      return riga(!!x, T.titoloMedaglia(p), x ? `il ${trnData(x.quando)}` : `Da prendere: il test di «${p.titolo}»`, x ? trnStelle(x.stelle) + ' ' : '');
    }).join('');
  }).join('');
  const fila = T.TRAGUARDI.map(g => { const x = m.traguardi.find(t => t.giorni === g); return riga(!!x, `${g} giorni di fila`, x ? `il ${trnData(x.quando)}` : 'Da prendere'); }).join('');
  document.querySelectorAll('.trn-med-foglio').forEach(f => f.parentNode.remove());
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto trn-foglio trn-med-foglio" style="--col:var(--gr-crescita)">${trnTesta('medaglia', 'Training', 'Le tue medaglie')}
    <div class="trn-foglio-corpo"><p class="trn-meta">${m.totale} ${m.totale === 1 ? 'medaglia' : 'medaglie'} · ${m.stelle} ${m.stelle === 1 ? 'stella' : 'stelle'} · record ${m.record} ${m.record === 1 ? 'giorno' : 'giorni'} di fila</p>
      ${livelli}<h4>Giorni di fila</h4>${fila}</div></div>`;
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  velo.querySelector('.trn-x').onclick = chiudi;
}
// Per la riga «Il mio Training» del Profilo: livello, medaglie, stelle e giorni di fila (null se non si riesce a leggere)
async function trnMioRiepilogo(chi) {
  const io = chi || trnDi(), oggi = trnOggi();
  const [test, giorni] = await Promise.all([
    dbq('training: test', supa.from('training_test').select('percorso, giuste, totale, fatto_il').eq('user_id', io)),
    dbq('training: giorni', supa.from('training_giorni').select('giorno').eq('user_id', io).gte('giorno', MB21Training.piuGiorni(oggi, -400))),
  ]);
  if (test.error || giorni.error) return null;
  return MB21Training.riepilogo(test.data || [], (giorni.data || []).map(g => g.giorno), oggi);
}

// ── Impara: la scala che sale ────────────────────────────────

// Dall'alto in basso: i livelli chiusi (col lucchetto e i loro temi), poi i livelli aperti con i loro percorsi, il primo in basso
// accanto alla base del livello. Dentro un livello i percorsi si aprono uno dopo l'altro (MB21Training.scala); quello da fare adesso
// ha «Sei qui».
function trnScala(sc) {
  const livelli = [...sc.livelli].reverse();
  return `<div class="trn-scala">${livelli.map(l => {
    if (!l.aperto) {
      const sopraQui = sc.qui && l.numero === sc.qui.numero + 1;
      return `<div class="trn-gradino chiuso"><span class="trn-lucchetto">${ic('lucchetto')}</span><div><b>${esc(l.nome)}</b>
        <small>${sopraQui ? `Si apre quando superi i test del livello ${esc(sc.qui.nome)}` : esc(l.sotto)}</small></div></div>`;
    }
    // un livello appena aperto i cui percorsi non sono ancora scritti: lo dice, invece di restare vuoto
    // nota 085 bis e ter (Ignazio 24/10): la telefonata è una pallina piccola attaccata in alto al tondo del suo percorso, con la sua scritta accanto
    const nodi = l.percorsi.length ? [...l.percorsi].reverse().map(p => trnNodoConversazione(p, l.percorsi.indexOf(p)) + trnNodo(p, l.percorsi.indexOf(p), l === sc.qui && p.id === sc.percorso)).join('')
      : `<div class="trn-nodo presto" style="--x:0px"><span class="trn-tondo-n">${ic('crescita', 26)}</span><div><b>I percorsi del livello ${esc(l.nome)}</b><small>In preparazione</small></div></div>`;
    return `${nodi}<div class="trn-gradino ${l.superato ? 'fatto' : 'qui'}">${l.superato ? ic('fatto') : ''}<div><b>${esc(l.nome)}</b>
      <small>${l.superato ? 'Livello superato' : `Livello ${l.numero} di ${sc.livelli.length} · ${esc(l.sotto)}`}</small></div></div>`;
  }).join('')}</div>`;
}
// un percorso: il tondo (a zig-zag, come Duolingo) e accanto il titolo con i progressi
const TRN_ZIGZAG = [0, 56, 112, 56];   // dove sta il tondo del percorso i-esimo (64 px)
function trnNodo(p, i, qui) {
  const x = TRN_ZIGZAG[i % 4];
  if (!p.pronto) return `<div class="trn-nodo presto" style="--x:${x}px"><span class="trn-tondo-n">${ic(p.icona, 26)}</span>
    <div><b>${esc(p.titolo)}</b><small>In arrivo</small></div></div>`;
  if (!p.aperto) return `<div class="trn-nodo chiuso" style="--x:${x}px"><span class="trn-tondo-n">${ic('lucchetto', 26)}</span>
    <div><b>${esc(p.titolo)}</b><small>Si apre quando hai visto tutte le carte di «${esc(p.prima)}»</small></div></div>`;
  const s = p.stato, stato = s.superato ? 'fatto' : qui ? 'qui' : 'aperto';
  const sotto = s.superato ? `${trnStelle(s.stelle)} ${esc(MB21Training.titoloMedaglia(p))}`
    : s.testAperto ? 'Le sai: il test è aperto'
    : s.tutteViste ? `Le hai viste tutte: ne sai ${s.sapute} di ${s.totale}`
    : s.viste ? `${s.viste} di ${s.totale} carte` : `${s.totale} carte, poi il test`;
  return `<button class="trn-nodo ${stato}" data-percorso="${esc(p.id)}" style="--x:${x}px"><span class="trn-tondo-n">${ic(s.superato ? 'medaglia' : p.icona, 26)}</span>
    <div><b>${esc(p.titolo)}${qui ? '<span class="trn-qui">Sei qui</span>' : ''}</b><small>${sotto}</small></div></button>`;
}
// il role play accanto al suo percorso (prima solo Admin, dal 24/10 per tutti: nota 085; Ignazio 29/09: «percorso parallelo e visibile, con icona propria, adeguato al livello»).
// Nota 085 ter (Ignazio 24/10: «così sembra che faccia parte del percorso sopra… attaccarlo all'argomento a cui si riferisce, tipo una pallina più piccola di sopra»):
// una pallina piccola col telefono attaccata in alto, in diagonale, al tondo grande del suo percorso (come un satellite), con la scritta corta accanto, più
// piccola del titolo; sta dentro il blocco del percorso (lo spazio fra i percorsi resta quello di prima). La pallina e la scritta aprono la conversazione,
// il tondo grande il percorso.
// ── Allenamento a coppia e «Allenati a voce» (Ignazio 30/09; dal 24/10 per tutti, nota 085) ──
// A coppia («come chiede il manuale per i contatti: uno fa la parte del contatto, l'altro presenta, e alla fine si scambiano»): due persone, un telefono; chi ascolta
// legge ad alta voce quello che dice il contatto (una conversazione del percorso, o le scene delle carte), l'altro risponde con parole sue; poi chi ascolta tocca
// «Mostra la risposta del manuale» e dice com'è andata («Ci siamo» / «Da riprovare»). Alla fine: quante, cosa riprovare, il tempo; e «Scambiatevi».
// A voce (da soli, col cronometro): si sceglie quanto tempo si ha (3, 5 o 10 minuti) e le tappe si adattano: uno spunto da dire con parole tue (le carte frase) e
// un'obiezione a sorpresa (le carte scena), una dopo l'altra finché il tempo non finisce. Vale per tutti i percorsi che hanno scene o una conversazione.
function trnSceneCoppia(m) {
  const arr = x => (Array.isArray(x) ? x : [x]), caso = n => Math.floor(Math.random() * n), convs = trnConversazioniQui(m);
  if (convs.length) {
    const conv = convs[caso(convs.length)], car = MB21Training.CARATTERI[caso(2)].k;   // un contatto cordiale o di fretta
    const st = MB21Training.rpNuova(MB21Training.rpPersona(conv, 'Mario', false), null, car);
    return st.conv.scambi.map(sc => ({ dice: arr(sc.candidato).join(' '), giusta: sc.risposte.find(r => r.giusta).testo, perche: sc.perche, fonte: sc.fonte }));
  }
  const tutte = (m.carte || []).filter(c => c.tipo === 'scena' && Array.isArray(c.versioni) && c.versioni.length), mesc = tutte.map(c => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return mesc.slice(0, 6).map(c => { const v = c.versioni[caso(c.versioni.length)]; return { dice: v.scena, giusta: v.risposte[0], perche: c.perche, fonte: c.fonte }; });
}
// le tappe di «Allenati a voce»: spunti (frasi) e obiezioni a sorpresa (scene) a turno; ognuna pensata per circa un minuto
function trnTappeVoce(m, minuti) {
  const caso = n => Math.floor(Math.random() * n), mesc = a => a.map(c => [Math.random(), c]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const frasi = mesc((m.carte || []).filter(c => c.tipo === 'frase' && c.davanti && c.dietro)), scene = mesc((m.carte || []).filter(c => c.tipo === 'scena' && Array.isArray(c.versioni) && c.versioni.length));
  const tappe = [];
  for (let i = 0; tappe.length < minuti && (frasi.length || scene.length); i++) {
    if ((i % 2 === 0 && frasi.length) || !scene.length) { const c = frasi.shift(); tappe.push({ tipo: 'spunto', dice: c.davanti, giusta: c.dietro, perche: c.perche, fonte: c.fonte }); }
    else { const c = scene.shift(), v = c.versioni[caso(c.versioni.length)]; tappe.push({ tipo: 'sorpresa', dice: v.scena, giusta: v.risposte[0], perche: c.perche, fonte: c.fonte }); }
  }
  return tappe;
}
function trnSeduta(modo) {
  const coppia = modo === 'coppia';
  const mazzi = (TRN.mazzi || []).filter(m => (coppia && Array.isArray(m.conversazioni)) || (m.carte || []).some(c => c.tipo === 'scena')).sort((a, b) => a.percorso.titolo.localeCompare(b.percorso.titolo, 'it'));
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto trn-sessione trn-rp"><div class="trn-ses-testa"><button class="trn-x" aria-label="Chiudi">${ic('chiudi')}</button><div class="trn-ses-titolo">${coppia ? 'Allenamento a coppia' : 'Allenati a voce'}</div></div>
    <div class="trn-rp-chat"></div><div class="trn-rp-fondo"></div></div>`;
  document.body.appendChild(velo);
  const foglio = velo.querySelector('.foglio'), corpo = velo.querySelector('.trn-rp-chat'), fondo = velo.querySelector('.trn-rp-fondo');
  let clock = null, minuti = 5;
  const ferma = () => { clearInterval(clock); };
  const chiudi = () => { ferma(); velo.remove(); };
  velo.querySelector('.trn-x').onclick = chiudi;
  const scegli = () => {
    ferma();
    corpo.innerHTML = (coppia
      ? `<div class="trn-esito si"><b>Uno ascolta, l'altro risponde</b>Con il tuo sponsor o il tuo upline, di persona o al telefono. Chi ascolta legge quello che dice il contatto; l'altro risponde con parole sue. Alla fine vi scambiate.</div>`
      : `<div class="trn-esito si"><b>Parla ad alta voce</b>Uno spunto da dire con parole tue e un'obiezione a sorpresa, una dopo l'altra. Poi guardi la risposta del manuale e dici com'è andata.</div>`);
    fondo.innerHTML = `${coppia ? '' : `<div class="trn-chiede">Quanto tempo hai?</div><div class="trn-risposte trn-tempi">${[3, 5, 10].map(n => `<button data-t="${n}" class="${n === minuti ? 'scelta' : ''}">${n} minuti</button>`).join('')}</div>`}
      <div class="trn-chiede">Cosa ${coppia ? 'allenate' : 'alleni'}?</div><div class="trn-risposte">${mazzi.map((m, i) => `<button data-m="${i}">${esc(m.percorso.titolo)}${coppia && Array.isArray(m.conversazioni) ? '<small>con la conversazione</small>' : ''}</button>`).join('')}</div>`;
    fondo.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { minuti = Number(b.dataset.t); fondo.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('scelta', x === b)); });
    fondo.querySelectorAll('[data-m]').forEach(b => b.onclick = () => via(mazzi[Number(b.dataset.m)]));
    foglio.scrollTo({ top: 0 });
  };
  const via = m => {
    const tappe = coppia ? trnSceneCoppia(m) : trnTappeVoce(m, minuti), esiti = [], t0 = Date.now(), tot = minuti * 60;
    const trascorso = () => Math.floor((Date.now() - t0) / 1000), mmss = s => `${Math.floor(Math.max(s, 0) / 60)}:${String(Math.max(s, 0) % 60).padStart(2, '0')}`;
    const tempo = () => (coppia ? mmss(trascorso()) : `restano ${mmss(tot - trascorso())}`);
    const passo = i => {
      if (i >= tappe.length || (!coppia && trascorso() >= tot)) return fine(i);
      const sc = tappe[i];
      corpo.innerHTML = `<div class="trn-chiede">${esc(m.percorso.titolo)} · ${i + 1}${coppia ? ` di ${tappe.length}` : ''} · <span id="trn-cp-tempo">${tempo()}</span></div>
        <div class="trn-rp-b lui"><small>${coppia ? 'Chi ascolta legge ad alta voce' : sc.tipo === 'spunto' ? 'Dillo a voce, con parole tue' : 'A sorpresa! Cosa rispondi?'}</small><p>${esc(sc.dice)}</p></div>`;
      fondo.innerHTML = `<button class="primario" id="trn-cp-mostra">${coppia ? 'Ha risposto: mostra la risposta del manuale' : 'Ho risposto a voce: mostra la risposta del manuale'}</button><button class="link" id="trn-cp-esci">Chiudi</button>`;
      fondo.querySelector('#trn-cp-esci').onclick = chiudi;
      fondo.querySelector('#trn-cp-mostra').onclick = () => {
        corpo.insertAdjacentHTML('beforeend', `<div class="trn-esito si"><b>La risposta del manuale</b>${esc(sc.giusta)}<br><small>${esc(sc.perche || '')}</small>${trnFonte(sc)}</div>`);
        trnCollegaFonte(corpo);
        fondo.innerHTML = `<div class="trn-chiede">Com'è andata?</div><div class="trn-risposte"><button data-e="1">Ci siamo</button><button data-e="0">Da riprovare</button></div>`;
        fondo.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { esiti.push(b.dataset.e === '1'); passo(i + 1); });
        foglio.scrollTo({ top: foglio.scrollHeight, behavior: mvScorre() });
      };
      foglio.scrollTo({ top: 0 });
    };
    const fine = fatte => {
      ferma();
      const fatti = tappe.slice(0, fatte), bene = esiti.filter(Boolean).length, dariprovare = fatti.filter((_, i) => !esiti[i]);
      corpo.innerHTML = `<div class="trn-esito ${dariprovare.length ? 'no' : 'si'}"><b>${bene} su ${fatti.length} ci siamo, in ${mmss(trascorso())}</b>${dariprovare.length ? 'Da riprovare la prossima volta:' : 'Tutte le risposte sono andate bene.'}</div>
        ${dariprovare.map(sc => `<div class="trn-esito no"><b>${esc(sc.dice)}</b>${esc(sc.giusta)}</div>`).join('')}`;
      fondo.innerHTML = `<button class="primario" id="trn-cp-scambio">${coppia ? "Scambiatevi: ora risponde l'altro" : 'Ancora, con altre tappe'}</button><button class="trn-secondo" id="trn-cp-altro">Un altro percorso</button><button class="link" id="trn-cp-chiudi">Chiudi</button>`;
      fondo.querySelector('#trn-cp-scambio').onclick = () => via(m);
      fondo.querySelector('#trn-cp-altro').onclick = scegli;
      fondo.querySelector('#trn-cp-chiudi').onclick = chiudi;
      foglio.scrollTo({ top: 0 });
    };
    clock = setInterval(() => { const e = document.getElementById('trn-cp-tempo'); if (e) e.textContent = tempo(); if (!velo.isConnected) ferma(); }, 1000);
    if (!tappe.length) { corpo.innerHTML = '<div class="trn-esito no"><b>Non ci sono ancora tappe per questo percorso</b>Scegline un altro.</div>'; return; }
    passo(0);
  };
  scegli();
}
const trnCoppia = () => trnSeduta('coppia'), trnAllenatiAVoce = () => trnSeduta('voce');
// Le prove del role play (l'Admin le vede tutte; un partner le sue, dal 24/10: nota 085): cosa c'è in `training_prove_rp` (una riga per telefonata finita, dell'Admin; quando i partner veri proveranno, anche le loro):
// per conversazione e per carattere quante prove, quante arrivano in fondo, quante volte si aggancia chi esce, e dove si sbaglia di più (il nome dello scambio)
async function trnProveRp() {
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio trn-corr"><h3>Le prove del role play</h3><div id="trn-pr-corpo"><p class="sotto">Un momento…</p></div><button class="link" id="trn-pr-no">Chiudi</button></div>`;
  document.body.appendChild(velo);
  velo.onclick = ev => { if (ev.target === velo) velo.remove(); };
  velo.querySelector('#trn-pr-no').onclick = () => velo.remove();
  // l'Admin le vede tutte; un partner le sue (nota 085)
  let domanda = supa.from('training_prove_rp').select('conversazione, carattere, esito, agganciato, scambi, passi_falsi, sbagliati');
  if (!eAdmin()) domanda = domanda.eq('user_id', ST.utente.id);
  const { data, error } = await dbq('prove del role play', domanda.order('creata_il', { ascending: false }).limit(2000));
  const corpo = velo.querySelector('#trn-pr-corpo');
  if (error) { corpo.innerHTML = '<p class="sotto">Non riesco a leggerle adesso: riprova.</p>'; return; }
  const righe = data || [];
  if (!righe.length) { corpo.innerHTML = '<p class="sotto">Ancora nessuna prova: appena finisci una telefonata compare qui.</p>'; return; }
  const somma = (chiave, etichetta) => {
    const g = {};
    righe.forEach(r => { const k = etichetta(r[chiave]); const x = g[k] || (g[k] = { n: 0, ok: 0, agg: 0, falsi: 0 }); x.n++; if (r.esito === 'ok') x.ok++; if (r.agganciato) x.agg++; x.falsi += r.passi_falsi; });
    return Object.entries(g).sort((a, b) => b[1].n - a[1].n).map(([k, x]) => `<div class="trn-esito ${x.ok === x.n ? 'si' : 'no'}"><b>${esc(k)}</b>${x.n} ${x.n === 1 ? 'prova' : 'prove'} · ${x.ok} ${x.ok === 1 ? 'arrivata' : 'arrivate'} in fondo · ${x.agg} ${x.agg === 1 ? 'agganciata' : 'agganciate'} · ${(x.falsi / x.n).toFixed(1).replace('.', ',')} passi falsi in media</div>`).join('');
  };
  const sbagli = {};
  righe.forEach(r => (r.sbagliati || []).forEach(id => { const k = typeof id === 'number' ? `scambio ${id} (prove vecchie)` : String(id); sbagli[k] = (sbagli[k] || 0) + 1; }));
  const top = Object.entries(sbagli).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const car = k => (MB21Training.rpCarattere(k) || {}).nome || 'senza carattere';
  corpo.innerHTML = `<h4 class="trn-rp-manuale">Per conversazione</h4>${somma('conversazione', k => k)}
    <h4 class="trn-rp-manuale">Per carattere</h4>${somma('carattere', car)}
    <h4 class="trn-rp-manuale">Dove si sbaglia di più</h4>${top.length ? top.map(([k, n]) => `<div class="trn-esito no"><b>${esc(k)}</b>${n} ${n === 1 ? 'volta' : 'volte'}</div>`).join('') : '<p class="sotto">Nessun passo falso registrato.</p>'}`;
}
// ── Test d'ingresso (Ignazio 25/09, costruito il 30/09; dal 24/10 per tutti, nota 085): «per chi è già avanti: supera i test dei livelli che conosce e parte dal suo, senza rifare tutte le carte» ──
// Per ogni percorso, dal Nuovo in su, il test di sempre (10 carte, dal 70% il percorso è superato) senza dover prima studiare le carte; se lo superi passa al percorso dopo,
// se no ti fermi lì e parti da quel percorso. Le stelle e le medaglie sono quelle vere, guadagnate con il test.
function trnTestIngresso() {
  const prossimo = () => {
    const sc = MB21Training.scala(TRN.mazzi, TRN.stati, TRN.test, trnOggi());
    for (const l of sc.livelli) { if (!l.aperto) break; const p = l.percorsi.find(x => x.pronto && !(x.stato && x.stato.superato)); if (p) return { l, p }; }
    return null;
  };
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio trn-corr"><h3>Test d'ingresso</h3><div id="trn-ti-corpo"></div></div>`;
  document.body.appendChild(velo);
  velo.onclick = ev => { if (ev.target === velo) velo.remove(); };
  const corpo = velo.querySelector('#trn-ti-corpo');
  const fine = () => {
    const x = prossimo();
    corpo.innerHTML = x ? `<div class="trn-esito si"><b>Parti da qui</b>Livello ${esc(x.l.nome)}, «${esc(x.p.titolo)}». I percorsi prima li hai superati con il test.</div>
        <button class="primario" id="trn-ti-vai">Vai al Training</button>`
      : `<div class="trn-esito si"><b>Hai superato tutto quello che c'è</b>Non ci sono altri percorsi da fare adesso.</div><button class="primario" id="trn-ti-vai">Vai al Training</button>`;
    corpo.querySelector('#trn-ti-vai').onclick = () => { velo.remove(); TRN.vista = 'impara'; disegnaTraining(); window.scrollTo({ top: 0 }); };
  };
  const avanti = () => {
    const x = prossimo();
    if (!x) return fine();
    const carte = MB21Training.pescaTest(x.p.mazzo, TRN.stati);
    const prima = TRN.test.length;
    velo.style.display = 'none';
    trnSessione(carte, 'test', `Test d'ingresso · ${x.p.titolo}`, () => {
      velo.style.display = '';
      const ultimo = TRN.test.length > prima ? TRN.test[TRN.test.length - 1] : null;
      if (ultimo && MB21Training.stelle(ultimo.giuste, ultimo.totale) >= 1) return avanti();   // superato: il percorso dopo
      fine();   // non superato, oppure uscito dal test: si parte da qui
    });
  };
  const x = prossimo();
  corpo.innerHTML = x ? `<div class="trn-chiede">Sei già avanti? Fai i test dei livelli che conosci, senza rifare tutte le carte.</div>
      <div class="trn-esito si"><b>Come funziona</b>Per ogni percorso, dal Nuovo in su, 10 domande: dal 70% il percorso è superato e passi al successivo. Dove non superi, parti da lì.</div>
      <button class="primario" id="trn-ti-via">Comincia da ${esc(x.p.titolo)}</button><button class="link" id="trn-ti-no">Chiudi</button>`
    : `<div class="trn-esito si"><b>Hai superato tutto quello che c'è</b></div><button class="link" id="trn-ti-no">Chiudi</button>`;
  const via = corpo.querySelector('#trn-ti-via');
  if (via) via.onclick = avanti;
  corpo.querySelector('#trn-ti-no').onclick = () => velo.remove();
}
// ── «Dove sei, dove vuoi andare» (voluta da Ignazio il 24/09, solo Admin per ora) ──
// Sospesa al rilascio del 01/10 (Ignazio: «fino a quando non lo capisco bene»). La tabella `training_obiettivo` c'è nel database (dal 02/10; Fondamenta 015, 03/10): per riaccenderla basta `true`.
const DOVE_SEI_VISIBILE = false;
// Un tocco su una delle tre fasce di guadagno del Manuale di Avvio (pag. 17), i tuoi numeri dell'ultimo mese (`volumi_mese`, gli stessi della Mappa), quanto manca,
// la strada che mostra il manuale (esempi pag. 20-22) e il livello del Training da studiare. La scelta si salva in `training_obiettivo`.
const TRN_FASCE = [
  { k: 'arrotondamento', nome: 'Un arrotondamento', euro: '200-500 € al mese', sotto: 'Per arrivare meglio alla fine del mese', rif: 200, livello: 'Sponsor',
    strada: 'Il manuale parte da 200 punti al mese, sviluppati con i tuoi ordini e con quelli di alcuni clienti: è il primo livello del Bonus Attività, il 3%. Nell\'esempio sono 90,48 € di provvigione e 13,57 € di bonus.' },
  { k: 'piano_b', nome: 'Un piano B', euro: '2.000-3.000 € al mese', sotto: 'Una grande sicurezza per la famiglia', rif: 4200, livello: 'Leader Executive',
    strada: 'Il manuale mostra cosa succede costruendo una squadra: con 5 persone che sviluppano 200 punti a testa sei a 1.200 punti (il 9%, 229 € di bonus); con 21 persone sei a 4.200 punti (il 15%, 1.500 € di bonus).' },
  { k: 'indipendenza', nome: 'L\'indipendenza economica', euro: '8.000-10.000 € al mese', sotto: 'Cambia la vita, non solo per l\'importo ma per la libertà', rif: 10200, livello: 'Leader Argento',
    strada: 'Con 51 persone a 200 punti sei a 10.200 punti, il 21%: 5.057 € di bonus al mese. In più il Bonus Leader (il 6% sul volume dei gruppi che arrivano al 21%) e le qualifiche: lo Smeraldo Fondatori ha un reddito medio in Europa di 8.230 € al mese.' }];
async function trnDoveSei() {
  if (trnSoloGuardo()) return trnAvvisoSoloGuardo();
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio trn-corr"><h3>Dove sei, dove vuoi andare</h3><div id="trn-ds-corpo"><p class="sotto">Un momento…</p></div></div>`;
  document.body.appendChild(velo);
  const corpo = velo.querySelector('#trn-ds-corpo'), foglio = velo.querySelector('.foglio');
  velo.onclick = ev => { if (ev.target === velo) velo.remove(); };
  const io = ST.utente && ST.utente.id, partner = ST.utente && ST.utente.partner_id;
  const [ob, vol] = await Promise.all([
    dbq('la mia fascia', supa.from('training_obiettivo').select('fascia').eq('user_id', io).maybeSingle()),
    partner ? dbq('i miei numeri', supa.from('volumi_mese').select('mese, vpp, vpg, bonus, al_livello_successivo').eq('partner_id', partner).order('mese', { ascending: false }).limit(1)) : { data: [] }]);
  let fascia = !ob.error && ob.data ? ob.data.fascia : null;
  const ultimo = !vol.error && vol.data && vol.data[0] ? vol.data[0] : null;
  const num = n => Number(n || 0).toLocaleString('it-IT', { maximumFractionDigits: 0 });
  const scegli = () => {
    corpo.innerHTML = `<div class="trn-chiede">Dove vuoi andare? Sempre in aggiunta al tuo reddito di adesso.</div><div class="trn-risposte">${TRN_FASCE.map(f => `<button data-f="${f.k}">${esc(f.nome)} · ${esc(f.euro)}<small>${esc(f.sotto)}</small></button>`).join('')}</div>
      <button class="link" id="trn-ds-no">Chiudi</button>`;
    corpo.querySelectorAll('[data-f]').forEach(b => b.onclick = async () => {
      const k = b.dataset.f;
      const { error } = await dbq('salvo la fascia', supa.from('training_obiettivo').upsert({ user_id: io, fascia: k, aggiornata_il: new Date().toISOString() }));
      if (error) mostraToast('Non salvato: riprova.'); else fascia = k;
      risultato();
    });
    corpo.querySelector('#trn-ds-no').onclick = () => velo.remove();
  };
  const risultato = () => {
    const f = TRN_FASCE.find(x => x.k === fascia);
    if (!f) return scegli();
    const sc = MB21Training.scala(TRN.mazzi, TRN.stati, TRN.test, trnOggi()), qui = sc.qui, livello = sc.livelli.find(l => l.nome === f.livello);
    const mese = ultimo ? new Date(ultimo.mese + 'T12:00:00').toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }) : '';
    const vpg = ultimo ? Number(ultimo.vpg) || 0 : 0, manca = Math.max(0, f.rif - vpg);
    corpo.innerHTML = `<div class="trn-esito si"><b>Dove vuoi andare</b>${esc(f.nome)} · ${esc(f.euro)}</div>
      <div class="trn-esito ${ultimo ? 'si' : 'no'}"><b>Dove sei</b>${ultimo ? `A ${esc(mese)}: ${num(ultimo.vpp)} punti personali e ${num(ultimo.vpg)} di gruppo${Number(ultimo.bonus) ? `, bonus ${num(ultimo.bonus)} €` : ''}.` : 'Non ho ancora i tuoi numeri: compaiono quando il file Amway del mese è stato caricato.'}</div>
      <div class="trn-esito no"><b>Cosa manca</b>${ultimo ? (manca ? `Il riferimento del manuale per questa fascia è ${num(f.rif)} punti di gruppo al mese: ti mancano circa ${num(manca)} punti.${Number(ultimo.al_livello_successivo) ? ` Al prossimo livello del Bonus Attività ti mancano ${num(ultimo.al_livello_successivo)} punti.` : ''}` : `Hai già superato il riferimento del manuale per questa fascia (${num(f.rif)} punti di gruppo).`) : 'Appena ho i tuoi numeri te lo dico.'}</div>
      <div class="trn-esito si"><b>La strada, nel manuale</b>${esc(f.strada)}</div>
      <div class="trn-esito si"><b>Cosa studiare</b>${qui ? `Sei al livello ${esc(qui.nome)}. ` : ''}Per questa fascia ti consiglio il livello ${esc(f.livello)}${livello && !livello.percorsi.length ? ' (i suoi percorsi sono in preparazione)' : ''}.</div>
      <button class="primario" id="trn-ds-training">Vai al Training</button><button class="trn-secondo" id="trn-ds-cambia">Cambia fascia</button><button class="link" id="trn-ds-no">Chiudi</button>`;
    corpo.querySelector('#trn-ds-training').onclick = () => { velo.remove(); TRN.vista = 'impara'; disegnaTraining(); window.scrollTo({ top: 0 }); };
    corpo.querySelector('#trn-ds-cambia').onclick = scegli;
    corpo.querySelector('#trn-ds-no').onclick = () => velo.remove();
    foglio.scrollTo({ top: 0 });
  };
  risultato();
}
// La prima telefonata del partner nuovo (dal 24/10 per tutti, nota 085; dal passo «Role Play» di «Il mio avvio»): il mazzo «I primi passi» porta una conversazione semplice, con uno della sua lista
async function trnProvaTelefonata() {
  const { data, error } = await dbq('la prima telefonata', supa.from('coach_batterie').select('batteria').eq('situazione', 'carte_primi_passi').maybeSingle());
  const convs = !error && data && data.batteria && data.batteria.conversazioni;
  if (!convs || !convs.length) return mostraToast('La prova non è pronta: riprova fra poco.');
  trnConversazione(convs);
}
function trnNodoConversazione(p, i) {
  const m = p.pronto && p.aperto && (TRN.mazzi || []).find(x => x.percorso.id === p.id), convs = m ? trnConversazioniQui(m) : [];
  if (!convs.length) return '';
  const testo = convs[0].ingresso || 'Conversazione';
  return `<button class="trn-satellite" data-rp="${esc(p.id)}" style="--x:${TRN_ZIGZAG[i % 4]}px"><span class="trn-pallina">${ic('chiamata', 16)}</span><span class="trn-sat-testo">${esc(testo)}</span></button>`;
}
const trnStelle = n => `<span class="trn-stelle">${[0, 1, 2].map(i => `<i class="${i < n ? 'presa' : ''}">${ic('stella', 14)}</i>`).join('')}</span>`;

// Il foglio di un percorso: a che punto sei, le carte nuove, il ripasso delle sue carte, il test, e cosa ascoltare e leggere
function trnApriPercorso(id) {
  const oggi = trnOggi(), m = (TRN.mazzi || []).find(x => x.percorso.id === id);
  if (!m) return;
  const liv = MB21Training.livelliVisibili().find(l => l.percorsi.some(p => p.id === id)), p = liv.percorsi.find(x => x.id === id);
  const s = MB21Training.statoPercorso(m, TRN.stati, TRN.test, oggi);
  const daFare = Math.min(MB21Training.LEZIONE, s.nuove);
  const suo = MB21Training.daRipassare([m], TRN.stati, oggi, TRN.segnali);
  const pct = n => Math.round(n / (s.totale || 1) * 100);
  const ultimo = s.ultimo ? `<div class="trn-ultimo">Ultimo test: <b>${s.ultimo.giuste} su ${s.ultimo.totale}</b> ${trnStelle(MB21Training.stelle(s.ultimo.giuste, s.ultimo.totale))}
    ${s.penultimo ? `<span>· la volta prima ${s.penultimo.giuste} (${trnDiff(s.ultimo.giuste - s.penultimo.giuste)})</span>` : ''}</div>` : '';
  // per approfondire: da dove vengono le sue carte (i capitoli del manuale, le tracce del BSM, i libri), poi il manuale e le tracce
  // del settore di Studia con lo stesso nome; senza doppioni, prima il manuale
  const fonti = m.carte.flatMap(c => [c.fonte, c.fonte2]).filter(Boolean)
    .map(f => (f.tipo === 'manuale' ? MB21Training.capitoloDi(TRN.voci, f.pag) : (TRN.voci || []).find(v => v.id === f.id))).filter(v => !v || v.cert);   // solo il certificato (29/09)
  const delSettore = (TRN.voci || []).filter(c => c.cert && c.settori.includes(p.settore || p.titolo) && (c.tipo === 'manuale' || (c.tipo === 'traccia' && c.sezione)));
  // dal 26/09 anche le tracce che la riga «MB21:» del loro PAL manda a questo percorso
  // le tracce del BSM con il PAL nuovo e, dal 27/09, i libri con il PAL nuovo (la riga MB21 del libro; per i libri niente fase, quindi «Mentalità» non porta da sola)
  const daMb21 = (TRN.voci || []).filter(c => c.cert && ((c.tipo === 'traccia' && c.sezione && MB21Training.percorsiDaMb21(c.appunti).includes(p.id))
    || (c.tipo === 'libro' && c.mb21 && MB21Training.percorsiDaMb21({ mb21: c.mb21 }).includes(p.id))));
  // prima le fonti delle carte, poi le tracce mandate dalla riga MB21, poi il resto del settore
  const tutteStudio = [...new Set([...fonti, ...daMb21, ...delSettore].filter(Boolean))].sort((a, b) => TRN_ORDINE.indexOf(a.tipo) - TRN_ORDINE.indexOf(b.tipo)
    || (a.tipo === 'manuale' ? parseInt(a.pagine, 10) - parseInt(b.pagine, 10) : 0));
  // liste corte (Ignazio 26/09: «tutto veloce e impattante»): le prime 6, poi «Mostra tutte»
  const kTutte = 'percorso|' + p.id, mostraTutte = TRN.tutte[kTutte] || tutteStudio.length <= TRN_PRIME + 2;
  const studio = mostraTutte ? tutteStudio : tutteStudio.slice(0, TRN_PRIME);
  const siti = [...new Set(m.carte.flatMap(c => [c.fonte, c.fonte2]).filter(f => f && f.tipo === 'sito').map(f => f.titolo))];   // in fondo, i documenti Amway da cercare in Risorse
  const settore = TRN.cat.settori.find(x => x.nome === (p.settore || p.titolo));
  const conversazioni = trnConversazioniQui(m);
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto trn-foglio trn-percorso" style="--col:var(--gr-crescita)">
    ${trnTesta(p.icona, `${liv.nome} · percorso ${liv.percorsi.indexOf(p) + 1} di ${liv.percorsi.length}`, p.titolo)}
    <div class="trn-foglio-corpo">
      <p class="trn-testo">${esc(p.sotto)}</p>
      <div class="trn-avanzamento"><i style="width:${pct(s.viste)}%"></i><i class="sapute" style="width:${pct(s.sapute)}%"></i></div>
      <div class="trn-conti"><span><b>${s.sapute}</b> le sai</span><span><b>${s.viste - s.sapute}</b> in ripasso</span><span><b>${s.nuove}</b> nuove</span></div>
      ${daFare ? `<button class="primario trn-via" id="trn-impara">Impara ${daFare} ${daFare === 1 ? 'carta nuova' : 'carte nuove'}</button>` : ''}
      ${suo.length ? `<button class="trn-secondo" id="trn-ripassa-qui">Ripassa ${suo.length} ${suo.length === 1 ? 'carta' : 'carte'} di oggi</button>` : ''}
      <div class="trn-test ${s.testAperto ? '' : 'chiuso'}">
        <div class="trn-test-riga">${ic(s.testAperto ? 'obiettivi' : 'lucchetto', 22)}<div><b>Test finale · ${MB21Training.TEST} domande</b>
          <small>${s.testAperto ? 'Senza aiuti, anche a trabocchetto: dal 70% il percorso è superato.'
            : `Si apre quando ne sai almeno ${s.servono} su ${s.totale}: ora ne sai ${s.sapute}. Una carta la sai quando la azzecchi tre volte di fila, in giorni diversi: oggi, nel ripasso di domani e in quello di 3 giorni dopo.`}</small></div></div>
        ${ultimo}
        ${s.testAperto ? `<button class="${daFare || suo.length ? 'trn-secondo' : 'primario trn-via'}" id="trn-test">${s.ultimo ? 'Rifai il test' : 'Fai il test'}</button>` : ''}
      </div>
      ${conversazioni.length ? `<h4>Prova una conversazione</h4><button class="trn-riga" data-conv="0" style="--col:var(--gr-crescita)"><span class="trn-tondo">${ic('chiamata', 20)}</span>
        <div><b>${esc(conversazioni[0].ingresso || 'Prova una conversazione')}</b><small>Scegli chi hai davanti: se sbagli troppo, si irrigidisce e chiude.</small></div><span class="trn-freccia">›</span></button>` : ''}
      ${studio.length || siti.length ? `<h4>Per approfondire e imparare</h4>${studio.map(c => trnRiga(c, c.tipo === 'libro' ? TRN_LIBRI : settore ? settore.colore : 'var(--gr-crescita)')).join('')}${
        mostraTutte ? '' : `<button class="trn-tutte" id="trn-tutte-percorso" style="--col:var(--gr-crescita)">Mostra tutte le ${tutteStudio.length} ›</button>`}${
        siti.length ? `<a class="trn-riga" href="${MB21Training.RISORSE_AMWAY}" target="_blank" rel="noopener" style="--col:var(--gr-crescita)"><span class="trn-tondo">${ic(TRN_ICONA.sito, 20)}</span>
          <div><b>Le Risorse del sito Amway</b><small>${esc(siti.join(' · '))}</small></div><span class="trn-freccia">›</span></a>` : ''}` : ''}
    </div></div>`;
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  velo.querySelector('.trn-x').onclick = chiudi;
  const via = (carte, modo, titolo) => { chiudi(); trnSessione(carte, modo, titolo); };
  const b1 = velo.querySelector('#trn-impara'), b2 = velo.querySelector('#trn-ripassa-qui'), b3 = velo.querySelector('#trn-test');
  if (b1) b1.onclick = () => via(MB21Training.nuove(m, TRN.stati), 'impara', `${p.titolo} · Impara`);
  if (b2) b2.onclick = () => via(suo.slice(0, MB21Training.RIPASSO).map(x => x.carta), 'ripassa', `${p.titolo} · Ripassa`);
  if (b3) b3.onclick = () => via(MB21Training.pescaTest(m, TRN.stati), 'test', `${p.titolo} · Test finale`);
  velo.querySelectorAll('[data-conv]').forEach(b => b.onclick = () => { chiudi(); trnConversazione(conversazioni); });
  velo.querySelectorAll('[data-carta]').forEach(b => b.onclick = () => trnApriCarta(b.dataset.carta));
  const bt = velo.querySelector('#trn-tutte-percorso');
  if (bt) bt.onclick = () => { TRN.tutte[kTutte] = true; chiudi(); trnApriPercorso(id); };
}
const trnDiff = n => (n > 0 ? `+${n}` : n < 0 ? String(n) : 'uguale');

// ── Ripassa ─────────────────────────────────────────────────

function trnRipassa(rip, oggi) {
  if (!Object.keys(TRN.stati).length && !rip.length) return `<div class="riquadro trn-ripassa">${ic('orario', 30)}<b>Qui torna quello che impari</b>
    <p>Le carte che vedi in Impara tornano qui al momento giusto per non dimenticarle: domani, fra 3 giorni, fra una settimana… Cinque minuti al giorno bastano.</p>
    <button class="primario" data-vista="impara">Inizia da Impara</button></div>`;
  if (!rip.length) {
    const dopo = Object.entries(MB21Training.prossimiRipassi(TRN.stati, oggi)).sort(([a], [b]) => a.localeCompare(b))[0];
    const quando = dopo && (dopo[0] === MB21Training.piuGiorni(oggi, 1) ? 'domani' : 'il ' + new Date(dopo[0] + 'T12:00:00Z').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }));
    return `<div class="riquadro trn-ripassa fatto">${ic('fatto', 30)}<b>Per oggi il ripasso è fatto</b>
      <p>${dopo ? `Le prossime carte tornano ${quando}: ${dopo[1]} ${dopo[1] === 1 ? 'carta' : 'carte'}.` : 'Le carte torneranno quando sarà il momento.'} Intanto, in Impara ci sono carte nuove.</p>
      <button class="trn-secondo" data-vista="impara">Vai a Impara</button></div>`;
  }
  // nota Pagine 084, punto 1 (Ignazio 24/10): si dicono le 15 di adesso, non tutto l'arretrato; finite queste, se ce ne sono altre, ne arrivano altre 15
  const n = Math.min(rip.length, MB21Training.RIPASSO), capitate = rip.slice(0, n).filter(x => x.capitata).length, poi = Math.min(rip.length - n, MB21Training.RIPASSO);
  const minuti = Math.max(1, Math.round(n * 20 / 60));
  // v5 (nota 098): le parole del prototipo, «carte da ripassare oggi · circa 5 minuti · tornano quelle che stai imparando»
  if (trnV5()) return `<div class="riquadro trn-ripassa"><div class="trn-rip-n">${n}</div>
    <b>${n === 1 ? 'carta da ripassare oggi' : 'carte da ripassare oggi'}</b>
    <p>circa ${minuti} ${minuti === 1 ? 'minuto' : 'minuti'} · tornano quelle che stai imparando${capitate
      ? `. ${capitate === 1 ? 'Una viene' : capitate + ' vengono'} dalle obiezioni che ti sono capitate davvero` : ''}${poi ? `. Poi, se ti va, altre ${poi}` : ''}</p>
    <button class="primario" id="trn-via-ripasso">Inizia il ripasso</button></div>`;
  return `<div class="riquadro trn-ripassa"><div class="trn-rip-n">${n}</div>
    <b>${n === 1 ? 'carta da ripassare' : 'carte da ripassare'}</b>
    <p>Circa ${minuti} ${minuti === 1 ? 'minuto' : 'minuti'}, tutti i temi insieme.${capitate
      ? ` ${capitate === 1 ? 'Una viene' : capitate + ' vengono'} dalle obiezioni che ti sono capitate davvero nelle telefonate.` : ''}${poi ? ` Finite queste, se ti va, ne arrivano altre ${poi}.` : ''}</p>
    <button class="primario" id="trn-via-ripasso">Inizia il ripasso</button></div>`;
}

// «Dove sei arrivato» (v5, nota 098): il livello di adesso (MB21Training.scala, i dati già letti), il percorso dove sei, una barretta per percorso
// (piena = carte viste tutte o percorso superato) e «Percorso 2 di 6 · la prossima volta continui da qui in «Impara»». Il tocco porta a Impara, sul percorso di adesso.
function trnDoveArrivato(sc) {
  const l = sc && sc.qui;
  if (!l || !l.percorsi.length) return '';
  const i = l.percorsi.findIndex(p => p.id === sc.percorso), dove = i >= 0 ? l.percorsi[i] : null;
  const fatti = l.percorsi.filter(p => p.stato && p.stato.superato).length;
  return `<button class="riquadro trn-arrivato" data-dove-arrivato><span class="trn-arr-su"><b>DOVE SEI ARRIVATO</b><small>Livello ${l.numero} di ${sc.livelli.length}</small></span>
    <span class="trn-arr-tit">${esc(l.nome)}${dove ? ' · ' + esc(dove.titolo) : ''}</span>
    <span class="trn-arr-barre">${l.percorsi.map(p => `<i${p.stato && (p.stato.superato || p.stato.tutteViste) ? ' class="si"' : ''}></i>`).join('')}</span>
    <small>${dove ? `Percorso ${i + 1} di ${l.percorsi.length} · la prossima volta continui da qui in «Impara»` : l.superato ? 'Livello superato' : `${fatti} di ${l.percorsi.length} percorsi superati`}</small></button>`;
}

// ── La sessione: una carta alla volta ───────────────────────

// Impara e Ripassa: dopo ogni risposta si vede subito se è giusta, il perché e da dove viene (un tocco porta alla fonte in Studia);
// le sbagliate si ripropongono una volta in fondo, senza contare. Test: nessun aiuto finché non è finito, poi il punteggio, le stelle,
// «la volta scorsa» e tutte le risposte con quella giusta. Ogni risposta si salva subito (anche se si chiude a metà resta quello fatto).
function trnSessione(carte, modo, titolo, dopo) {
  if (trnSoloGuardo()) return trnAvvisoSoloGuardo();
  if (!carte || !carte.length) return mostraToast('Nessuna carta da fare adesso.');
  const coda = carte.map(c => ({ carta: c, ancora: false })), fatte = [];
  const test = modo === 'test', percorso = test ? (TRN.mazzi.find(m => m.carte.includes(carte[0])) || {}).percorso : null;
  let i = 0;
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto trn-sessione">
    <div class="trn-ses-testa"><button class="trn-x" aria-label="Chiudi">${ic('chiudi')}</button><div class="trn-ses-barra"><i></i></div><span class="trn-ses-n"></span></div>
    <div class="trn-ses-titolo"></div><div class="trn-ses-corpo"></div>
    <div class="trn-ses-fondo" hidden><button class="primario" id="trn-avanti">Avanti</button></div></div>`;
  document.body.appendChild(velo);
  const foglio = velo.querySelector('.foglio'), corpo = velo.querySelector('.trn-ses-corpo'), fondo = velo.querySelector('.trn-ses-fondo');
  const avanti = velo.querySelector('#trn-avanti');
  velo.querySelector('.trn-ses-titolo').textContent = titolo;
  const chiudi = () => { velo.remove(); if (dopo) return dopo(); if (ST.tab === 'training') disegnaTraining(); };   // `dopo`: il test d'ingresso riparte dal percorso dopo
  velo.querySelector('.trn-x').onclick = async () => {
    if (test && fatte.length && fatte.length < coda.length
      && !(await chiediConferma('Uscire dal test?', 'Le risposte date finora non fanno punteggio: il test si rifà quando vuoi.', 'Esci', false, '', 'Continua il test'))) return;
    chiudi();
  };
  const barra = () => {
    const tot = coda.length;
    velo.querySelector('.trn-ses-barra i').style.width = Math.round(Math.min(i, tot) / tot * 100) + '%';
    velo.querySelector('.trn-ses-n').textContent = `${Math.min(i + 1, tot)} di ${tot}`;   // v5 (nota 095): «3 di 15», il conto delle carte a parole
  };
  const risposto = (giusta, extra) => {
    const x = coda[i];
    if (!x.ancora) { fatte.push({ carta: x.carta, giusta, ...extra }); trnSalva(x.carta, giusta, modo); }
    if (!giusta && !test && !x.ancora) coda.push({ carta: x.carta, ancora: true });
  };
  const mostra = () => {
    if (i >= coda.length) return fine();
    barra();
    fondo.hidden = true;
    const x = coda[i], c = x.carta, d = MB21Training.domanda(c);
    const testa = `<div class="trn-tema">${esc(c.tema)}${x.ancora ? ' · riprova' : ''}</div>`;
    if (d.tipo === 'frase') {
      corpo.innerHTML = `<div class="trn-carta">${testa}<div class="trn-frase-davanti">${esc(d.davanti)}</div>
        <p class="trn-frase-aiuto">${esc(d.aiuto)}</p><button class="trn-secondo" id="trn-gira">Gira la carta</button></div>`;
      corpo.querySelector('#trn-gira').onclick = () => {
        corpo.innerHTML = `<div class="trn-carta">${testa}<div class="trn-frase-davanti piccola">${esc(d.davanti)}</div>
          <div class="trn-frase-dietro">${esc(d.dietro)}</div>${trnFonte(c)}
          <div class="trn-sapevo"><button class="no" data-s="0">Non la sapevo</button><button class="si" data-s="1">La sapevo</button></div>${trnCorreggi()}</div>`;
        trnCollegaFonte(corpo, c, { dove: modo, domanda: d.davanti });
        trnCollegaCorreggi(corpo, c, { dove: modo, domanda: d.davanti });
        corpo.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { risposto(b.dataset.s === '1', { scelta: b.textContent }); i++; mostra(); });
      };
      return;
    }
    corpo.innerHTML = `<div class="trn-carta">${testa}<div class="trn-domanda">${esc(d.testo)}</div>
      ${d.tipo === 'vf' ? '<div class="trn-chiede">Vero o falso?</div>' : d.tipo === 'scelta' ? '<div class="trn-chiede">Scegli quella completa</div>' : ''}
      <div class="trn-risposte${d.tipo === 'vf' ? ' trn-vf' : d.tipo === 'scelta' ? ' trn-scelta' : ''}">${d.risposte.map((r, k) => `<button data-r="${k}">${esc(r.testo)}</button>`).join('')}</div>
      <div class="trn-esito-posto"></div></div>`;
    corpo.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
      const r = d.risposte[Number(b.dataset.r)];
      corpo.querySelectorAll('[data-r]').forEach(x => { x.disabled = true; });
      if (test) {
        b.classList.add('scelta-test');
        risposto(r.giusta, { scelta: r.testo, domanda: d });
        return setTimeout(() => { i++; mostra(); }, 350);
      }
      b.classList.add(r.giusta ? 'giusta' : 'sbagliata');
      if (!r.giusta) corpo.querySelectorAll('[data-r]').forEach(x => { if (d.risposte[Number(x.dataset.r)].giusta) x.classList.add('giusta'); });
      corpo.querySelector('.trn-esito-posto').innerHTML = `<div class="trn-esito ${r.giusta ? 'si' : 'no'}"><b>${r.giusta ? 'Giusto!' : c.trabocchetto ? 'Era un trabocchetto!' : 'Non proprio'}</b>
        ${esc(c.perche || '')}${d.tipo === 'scelta' ? '<p class="trn-a-voce">Ora dilla a voce, con le tue parole.</p>' : ''}${trnFonte(c)}</div>${trnCorreggi()}`;
      trnCollegaFonte(corpo, c, { dove: modo, domanda: d.testo, scelta: r.testo, giusta: r.giusta });
      trnCollegaCorreggi(corpo, c, { dove: modo, domanda: d.testo, scelta: r.testo, giusta: r.giusta });
      risposto(r.giusta, { scelta: r.testo });
      fondo.hidden = false;
      avanti.focus({ preventScroll: true });
      foglio.scrollTo({ top: foglio.scrollHeight, behavior: mvScorre() });
    });
  };
  avanti.onclick = () => { i++; mostra(); foglio.scrollTo({ top: 0 }); };
  const fine = () => {
    velo.querySelector('.trn-ses-barra i').style.width = '100%';
    velo.querySelector('.trn-ses-n').textContent = '';
    fondo.hidden = false;
    avanti.textContent = 'Chiudi';
    avanti.onclick = chiudi;
    const giuste = fatte.filter(f => f.giusta).length, oggi = trnOggi();
    const fila = MB21Training.giorniDiFila(TRN.giorni.map(g => g.giorno), oggi);
    const filaHtml = `<div class="trn-fila">${ic('fiamma', 22)} <b>${fila.n} ${fila.n === 1 ? 'giorno' : 'giorni'} di fila</b>${[7, 30, 100].includes(fila.n) ? ' · traguardo!' : ''}</div>`;
    if (test) {
      const prima = TRN.test.filter(t => percorso && t.percorso === percorso.id).slice(-1)[0];
      const riga = { percorso: percorso && percorso.id, giuste, totale: fatte.length, fatto_il: new Date().toISOString() };
      const L = MB21Training.livelliVisibili(), gg = TRN.giorni.map(g => g.giorno), medPrima = MB21Training.medaglie(TRN.test, gg);
      TRN.test.push(riga);
      const medDopo = MB21Training.medaglie(TRN.test, gg), pDef = L.flatMap(l => l.percorsi).find(x => percorso && x.id === percorso.id);
      const nuova = medDopo.percorsi.some(x => x.id === riga.percorso) && !medPrima.percorsi.some(x => x.id === riga.percorso);
      const livello = medDopo.livelli.find(l => !medPrima.livelli.some(x => x.nome === l.nome));
      const dopoLiv = livello ? L[L.findIndex(l => l.nome === livello.nome) + 1] : null;
      dbq('training: test', supa.from('training_test').insert({ user_id: ST.utente.id, percorso: riga.percorso, giuste, totale: fatte.length,
        risposte: fatte.map(f => ({ carta: f.carta.id, giusta: f.giusta })) })).then(r => { if (r.error) trnAvvisaNonSalvato(); });
      const st = MB21Training.stelle(giuste, fatte.length);
      const righe = [st ? '' : '<b>Non ancora: dal 70% il percorso è superato.</b>', prima ? `La volta scorsa ${prima.giuste}: ${trnDiff(giuste - prima.giuste)}.` : '',
        st < 3 ? 'Le sbagliate tornano nel ripasso di domani.' : ''].filter(Boolean);
      corpo.innerHTML = `<div class="trn-fine">
        <div class="trn-grande">${giuste}<small>su ${fatte.length}</small></div>${trnStelle(st)}
        ${st && pDef ? `<div class="trn-medaglia-nuova">${ic('medaglia', 30)}<div><small>${nuova ? 'Nuova medaglia' : 'La tua medaglia'}${st === 3 ? ' · tutte giuste' : ''}</small>
          <b>${esc(MB21Training.complimenti(pDef))}</b></div></div>` : ''}
        ${livello ? `<div class="trn-livello-nuovo">${ic('crescita', 22)}<b>Complimenti! Livello ${esc(livello.nome)} superato${dopoLiv ? `: si apre ${esc(dopoLiv.nome)}` : ': hai completato tutto il Training'}.</b></div>` : ''}
        ${righe.length ? `<p>${righe.join('<br>')}</p>` : ''}${filaHtml}</div>
        <h4 class="trn-rif-t">Le tue risposte</h4>
        ${fatte.map((f, k) => `<div class="trn-rif ${f.giusta ? 'si' : 'no'}">${ic(f.giusta ? 'fatto' : 'chiudi', 18)}<div>${!f.giusta && f.carta.trabocchetto ? '<span class="trn-trab">Era un trabocchetto</span>' : ''}<b>${esc(f.domanda ? f.domanda.testo : '')}</b>
          ${f.giusta ? `<small>${esc(f.scelta)}</small>` : `<small class="tua">La tua: ${esc(f.scelta)}</small><small>Giusta: ${esc(f.domanda.risposte.find(r => r.giusta).testo)}</small>`}
          <small class="perche">${esc(f.carta.perche || '')}</small>${trnCorreggi(k)}</div></div>`).join('')}`;
      if (dopoLiv) avanti.textContent = `Vai a ${dopoLiv.nome}`;   // chiudendo, la scala si apre sul primo percorso del livello nuovo
      corpo.querySelectorAll('[data-correggi]').forEach(b => {
        const f = fatte[Number(b.dataset.correggi)];
        b.onclick = () => trnFoglioCorreggi(f.carta, { dove: 'test', domanda: f.domanda ? f.domanda.testo : '', scelta: f.scelta, giusta: f.giusta }, b);
      });
      return;
    }
    const tornano = {};
    for (const f of fatte) { const s = TRN.stati[f.carta.id]; if (s) tornano[s.prossima] = (tornano[s.prossima] || 0) + 1; }
    const quando = g => { const n = Math.round((Date.parse(g + 'T12:00:00Z') - Date.parse(oggi + 'T12:00:00Z')) / 864e5); return n === 1 ? 'domani' : n < 7 ? `fra ${n} giorni` : n < 14 ? 'fra una settimana' : n < 30 ? 'fra due settimane' : 'fra un mese'; };
    corpo.innerHTML = `<div class="trn-fine"><div class="trn-grande">${giuste}<small>su ${fatte.length}</small></div>
      <p><b>${giuste === fatte.length ? 'Tutte giuste!' : 'Fatto!'}</b> ${modo === 'impara' ? 'Queste carte ora sono tue: tornano nel ripasso al momento giusto.' : 'Il ripasso di queste carte è fatto.'}</p>
      <div class="trn-tornano">${Object.entries(tornano).sort(([a], [b]) => a.localeCompare(b)).map(([g, n]) => `<span><b>${n}</b> ${quando(g)}</span>`).join('')}</div>
      ${filaHtml}</div>`;
  };
  mostra();
}

// Prima solo per l'Admin, dal 24/10 per tutti (nota 085: «tutto quello che io vedo…»; Ignazio 24/09 sera: «se io vedo le risposte, non mi posso allenare… nella mia ci deve essere anche la cosa di poter
// fare gli aggiustamenti, mentre gli utenti normali non vedono questo passaggio»): sotto la risposta «Correggi questa carta», un foglio
// con il motivo a un tocco e cosa cambiare. La carta esatta, con quello che c'era sullo schermo, va in training_correzioni (ognuno manda le sue,
// solo l'Admin le legge); Claude corregge il mazzo nell'archivio e la segna risolta.
const TRN_MOTIVI = [['risposta', 'La risposta non è giusta'], ['non_chiara', 'Non si capisce'], ['altro', 'Altro']];
function trnCorreggi(k = '', t = 'Correggi questa carta') {
  return `<button class="trn-correggi" data-correggi="${k}">${ic('modifica', 16)} ${t}</button>`;   // nota 085: per tutti (prima solo l'Admin)
}
function trnCollegaCorreggi(el, carta, visto) {
  el.querySelectorAll('[data-correggi]').forEach(b => b.onclick = () => trnFoglioCorreggi(carta, visto, b));
}
function trnFoglioCorreggi(carta, visto, bottone) {
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio trn-corr"><h3>${esc(visto.titolo || 'Correggi questa carta')}</h3>
    <p>${esc(visto.domanda || '')} <small>${esc(carta.id)}</small></p>
    <div class="trn-corr-motivi">${TRN_MOTIVI.map(([k, t]) => `<button data-m="${k}">${esc(t)}</button>`).join('')}</div>
    <div class="campo"><textarea rows="3" maxlength="1000" placeholder="Cosa cambiare (se vuoi)"></textarea></div>
    <button class="primario" id="trn-corr-invia" disabled>Invia</button>
    <button class="link" id="trn-corr-no">Annulla</button></div>`;
  document.body.appendChild(velo);
  let motivo = null;
  const invia = velo.querySelector('#trn-corr-invia'), testo = velo.querySelector('textarea');
  const pronto = () => { invia.disabled = !motivo && !testo.value.trim(); };
  velo.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
    motivo = motivo === b.dataset.m ? null : b.dataset.m;
    velo.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('scelto', x.dataset.m === motivo));
    pronto();
  });
  testo.oninput = pronto;
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  velo.querySelector('#trn-corr-no').onclick = chiudi;
  invia.onclick = async () => {
    invia.disabled = true;
    const r = await dbq('training: correzione', supa.from('training_correzioni').insert({ user_id: ST.utente.id, carta: carta.id, motivo,
      testo: testo.value.trim() || null, visto }));
    if (r.error) { pronto(); return mostraToast('Correzione non salvata: riprova.'); }
    chiudi();
    if (bottone) { bottone.disabled = true; bottone.innerHTML = `${ic('fatto', 16)} Segnata`; }
    trnSvuotaCopia();   // nota 084: la prossima apertura rilegge carte e catalogo, così la carta corretta si vede subito
    mostraToast('Carta segnata per la correzione.');
  };
}

// da dove viene una carta; il tocco apre la fonte in Studia (il capitolo del manuale, la traccia, il libro) o, per Amway, la pagina Risorse del sito
function trnFonte(c) { return [c.fonte, c.fonte2].filter(Boolean).map(trnFonteUna).join(''); }   // fonte2: il secondo collegamento (29/09)
function trnFonteUna(f) {
  const t = MB21Training.fonte(f);
  if (!t) return '';
  if (f.tipo === 'sito') return `<a class="trn-fonte" href="${MB21Training.RISORSE_AMWAY}" target="_blank" rel="noopener">${ic(TRN_ICONA.sito, 16)} ${esc(t)} ›</a>`;
  const voce = f.tipo === 'manuale' ? MB21Training.capitoloDi(TRN.voci, f.pag) : (TRN.voci || []).find(v => v.id === f.id);
  return `<button class="trn-fonte" ${voce ? `data-fonte="${esc(voce.id)}"${f.tipo === 'libro' && f.capitolo ? ` data-cap="${esc(f.capitolo)}" data-pt="${(f.pt || []).join(',')}" data-az="${(f.az || []).join(',')}" data-tr="${(f.tr || []).join(',')}"` : ''}${f.tipo === 'traccia' ? ` data-sez="${esc(f.sezione || '')}" data-voce="${esc(f.voce || '')}" data-vi="${f.vi || 0}" data-pt="${(f.pt || []).join(',')}" data-az="${(f.az || []).join(',')}" data-tr="${(f.tr || []).join(',')}"` : ''}` : 'disabled'}>${ic(TRN_ICONA[f.tipo] || 'info', 16)} ${esc(t)}${voce ? ' ›' : ''}</button>`;
}
function trnCollegaFonte(el, carta, visto) { el.querySelectorAll('[data-fonte]').forEach(b => b.onclick = () => trnApriCarta(b.dataset.fonte, b.dataset.cap, (b.dataset.sez !== undefined || b.dataset.cap) ? { sezione: b.dataset.sez || '', voce: b.dataset.voce || '', vi: Number(b.dataset.vi || 0), pt: b.dataset.pt ? b.dataset.pt.split(',').map(Number) : null, az: b.dataset.az ? b.dataset.az.split(',').map(Number) : [], tr: b.dataset.tr ? b.dataset.tr.split(',').map(Number) : [] } : null, carta, visto)); }

// Ogni risposta si salva subito: la carta (scatola e prossimo ripasso) e il giorno di allenamento
async function trnSalva(carta, giusta, modo) {
  if (trnSoloGuardo()) return;   // nota Admin 006: mai una risposta scritta al posto di un altro
  const oggi = trnOggi(), ora = new Date().toISOString(), io = ST.utente.id;
  const nuovo = MB21Training.dopoRisposta(TRN.stati[carta.id], giusta, oggi, { test: modo === 'test' });
  TRN.stati[carta.id] = { carta: carta.id, ...nuovo, risposta_il: ora };
  let g = TRN.giorni.find(x => x.giorno === oggi);
  if (!g) TRN.giorni.push(g = { giorno: oggi, carte: 0 });
  g.carte++;
  const [a, b] = await Promise.all([
    dbq('training: carta', supa.from('training_carte').upsert({ user_id: io, carta: carta.id, ...nuovo, risposta_il: ora })),
    dbq('training: giorno', supa.from('training_giorni').upsert({ user_id: io, giorno: oggi, carte: g.carte })),
  ]);
  if (a.error || b.error) trnAvvisaNonSalvato();
}
function trnAvvisaNonSalvato() {
  if (TRN.nonSalvato) return;
  TRN.nonSalvato = true;
  mostraToast('Non riesco a salvare le risposte: controlla la connessione.');
  setTimeout(() => { TRN.nonSalvato = false; }, 60000);
}

// ── Studia: il catalogo (cantiere 42) ───────────────────────

function trnStudia() {
  const chips = [...TRN.cat.settori.map(s => s.nome), 'Libri'], cerco = !!TRN.cerca.trim();
  return `<div class="sotto trn-sotto">Il manuale, le tracce da ascoltare e i libri: tutto dal Sistema di Network 21.</div>
    <div class="cerca"><input id="trn-cerca" type="text" enterkeyhint="search" autocomplete="off" placeholder="Cerca un tema: tempo, paura, lista…" value="${esc(TRN.cerca)}">
      <button id="trn-via" aria-label="Cancella" ${cerco ? '' : 'hidden'}>${ic('chiudi')}</button></div>
    <div class="chips trn-chips">${chips.map(n => `<button data-settore="${esc(n)}" class="${!cerco && n === TRN.settore ? 'scelto' : ''}">${esc(n)}</button>`).join('')}</div>
    <div id="trn-studia">${cerco ? trnRisultati() : trnSettore()}</div>`;
}
function trnCollegaStudia() {
  const inp = document.getElementById('trn-cerca'), via = document.getElementById('trn-via');
  inp.oninput = () => {
    TRN.cerca = inp.value;
    via.hidden = !TRN.cerca.trim();
    app.querySelectorAll('[data-settore]').forEach(b => b.classList.toggle('scelto', !TRN.cerca.trim() && b.dataset.settore === TRN.settore));
    trnCorpoStudia();
  };
  via.onclick = () => { TRN.cerca = ''; disegnaTraining(); };
  app.querySelectorAll('[data-settore]').forEach(b => b.onclick = () => { TRN.settore = b.dataset.settore; TRN.cerca = ''; disegnaTraining(); });
  trnCollegaElenco(document.getElementById('trn-studia'));
}
// ridisegna solo la parte sotto i settori (mentre si scrive nella ricerca il campo resta dov'è)
function trnCorpoStudia() {
  const corpo = document.getElementById('trn-studia');
  if (!corpo) return;
  corpo.innerHTML = TRN.cerca.trim() ? trnRisultati() : trnSettore();
  trnCollegaElenco(corpo);
}
function trnCollegaElenco(el) {
  if (!el) return;
  el.querySelectorAll('[data-carta]').forEach(b => b.onclick = () => trnApriCarta(b.dataset.carta));
  el.querySelectorAll('[data-tutte]').forEach(b => b.onclick = () => { TRN.tutte[b.dataset.tutte] = true; trnCorpoStudia(); });
}

// un settore: la testata colorata con i conti, poi il manuale e le tracce del BSM
function trnSettore() {
  if (TRN.settore === 'Libri') return trnLibri();
  const s = TRN.cat.settori.find(x => x.nome === TRN.settore) || TRN.cat.settori[0];
  const qui = TRN.voci.filter(c => c.settori.includes(s.nome));
  const pagine = qui.filter(c => c.tipo === 'manuale');
  const bsm = qui.filter(c => c.tipo === 'traccia' && c.sezione).sort((a, b) => (b.appunti ? 1 : 0) - (a.appunti ? 1 : 0) || a.titolo.localeCompare(b.titolo, 'it'));
  const nTracce = bsm.length;
  const conti = [[pagine.length, pagine.length === 1 ? 'capitolo del manuale' : 'capitoli del manuale'], [nTracce, nTracce === 1 ? 'traccia' : 'tracce']].filter(([n]) => n);
  return `<div class="trn-settore" style="--col:${s.colore}"><span class="trn-icona">${ic(s.icona, 26)}</span>
      <div><b>${esc(s.nome)}</b><small>${esc(s.sotto || '')}</small><div class="trn-conti">${conti.map(([n, t]) => `<span><b>${n}</b> ${t}</span>`).join('')}</div></div></div>
    ${pagine.length ? `<h2>Nel Manuale di Avvio</h2>${pagine.map(c => trnRiga(c, s.colore)).join('')}` : ''}
    ${bsm.length ? `<h2>Da ascoltare nel BSM</h2>${trnElenco(bsm, s, 'bsm')}` : ''}`;
}
// un elenco di tracce: se è lungo, le prime e «Mostra tutte le N» (si ricorda finché la pagina è aperta)
function trnElenco(voci, s, chiave) {
  const k = s.nome + '|' + chiave, tutte = TRN.tutte[k] || voci.length <= TRN_PRIME + 2;
  return (tutte ? voci : voci.slice(0, TRN_PRIME)).map(c => trnRiga(c, s.colore)).join('')
    + (tutte ? '' : `<button class="trn-tutte" data-tutte="${esc(k)}" style="--col:${s.colore}">Mostra tutte le ${voci.length} ›</button>`);
}
// una riga del catalogo: un capitolo del manuale (con le pagine), una traccia, un libro
function trnRiga(c, colore) {
  let sotto = '';
  // il manuale con la sua icona e «Manuale di Avvio · pagine …», come le tracce con le cuffie (Ignazio 24/09, fatto il 25/09)
  if (c.tipo === 'manuale') sotto = [`Manuale di Avvio · ${String(c.pagine).includes('-') ? 'pagine' : 'pagina'} ${c.pagine}`, c.sintesi].filter(Boolean).map(esc).join(' · ');
  if (c.tipo === 'traccia') sotto = [c.autore, c.minuti ? c.minuti + ' min' : null, MB21Training.dove(c)].filter(Boolean).map(esc).join(' · ');
  if (c.tipo === 'libro') sotto = esc(c.autore || '');
  const badge = (c.appunti ? '<span class="trn-badge">Appunti</span>' : '') + (c.capitoli ? '<span class="trn-badge">Appunti per capitolo</span>' : '')
    + (c.solo_n21 ? '<span class="sh-chiede n21">solo da N21</span>' : '');
  return `<button class="trn-riga" data-carta="${esc(c.id)}" style="--col:${colore}">
    <span class="trn-tondo">${ic(TRN_ICONA[c.tipo] || 'info', 20)}</span>
    <div><b>${esc(c.titolo)}</b><small>${sotto}</small>${badge ? `<div>${badge}</div>` : ''}</div><span class="trn-freccia">›</span></button>`;
}
function trnLibri() {
  const libri = TRN.voci.filter(c => c.tipo === 'libro').sort((a, b) => (b.capitoli ? 1 : 0) - (a.capitoli ? 1 : 0) || a.titolo.localeCompare(b.titolo, 'it'));
  const capitoli = TRN.voci.filter(c => c.tipo === 'manuale').length;
  return `<div class="trn-settore" style="--col:${TRN_LIBRI}"><span class="trn-icona">${ic('libro', 26)}</span>
      <div><b>Libri</b><small>Il Manuale di Avvio e i libri consigliati da Network 21</small>
      <div class="trn-conti"><span><b>${libri.length}</b> libri</span></div></div></div>
    <h2>Il Manuale di Avvio</h2>
    <button class="trn-riga" data-carta="manuale" style="--col:${TRN_LIBRI}"><span class="trn-tondo">${ic('file', 20)}</span>
      <div><b>Il Manuale di Avvio</b><small>${capitoli} capitoli, con le pagine e di cosa parlano</small></div><span class="trn-freccia">›</span></button>
    <h2>Libri consigliati</h2>${libri.map(c => trnRiga(c, TRN_LIBRI)).join('')}`;
}
// la ricerca: tutto il catalogo, diviso per tipo
function trnRisultati() {
  const q = TRN.cerca.trim(), r = MB21Training.cerca(TRN.voci, q);
  if (!r.length) return `<div class="vuoto">Niente con «${esc(q)}». Prova con un'altra parola.</div>`;
  const colore = c => { if (c.tipo === 'libro') return TRN_LIBRI; const s = TRN.cat.settori.find(x => c.settori.includes(x.nome)); return s ? s.colore : 'var(--testo-soft)'; };
  return `<div class="sotto trn-sotto">${r.length} ${r.length === 1 ? 'risultato' : 'risultati'} per «${esc(q)}»</div>`
    + [['manuale', 'Nel Manuale di Avvio'], ['traccia', 'Tracce'], ['libro', 'Libri']].map(([t, titolo]) => {
      const g = r.filter(c => c.tipo === t);
      return g.length ? `<h2>${titolo}</h2>${g.map(c => trnRiga(c, colore(c))).join('')}` : '';
    }).join('');
}

// Il foglio di una voce del catalogo: il capitolo del manuale, la traccia (dove trovarla, di cosa parla, i suoi appunti), il libro
// ── Conversazione a scelte (29/09, Ignazio: «Marco ti dice l'obiezione, sotto scegli una risposta e la conversazione continua; se sbagli il candidato
// si irrigidisce e, alla fine, saluta e chiude»). Prima solo in locale, dal 30/09 online per l'Admin; dal 24/10 (nota 085) per tutti quelli che entrano
const trnInLocale = () => ['localhost', '127.0.0.1'].includes(location.hostname);
const trnConversazioniQui = m => (Array.isArray(m.conversazioni) ? m.conversazioni : []);
const trnTutteLeConversazioni = () => (TRN.mazzi || []).flatMap(m => trnConversazioniQui(m));
// le conversazioni raggruppate per percorso (Contattare, Dare Seguito…): [{nome, convs}]
const trnConversazioniPerPercorso = () => (TRN.mazzi || []).map(m => ({ nome: m.conversazioni_nome || (m.percorso && m.percorso.titolo) || 'Conversazione', convs: trnConversazioniQui(m) })).filter(g => g.convs.length);
// dalla scorciatoia in cima al Training: con una sola situazione si parte dritti, con più si sceglie cosa allenare
function trnScegliConversazione() {
  const g = trnConversazioniPerPercorso();
  if (g.length === 1) return trnConversazione(g[0].convs);
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio trn-corr"><h3>Cosa vuoi allenare?</h3>
    <div class="trn-risposte">${g.map((x, i) => `<button data-g="${i}">${esc(x.nome)}</button>`).join('')}</div><button class="link" id="trn-sc-no">Annulla</button></div>`;
  document.body.appendChild(velo);
  velo.onclick = ev => { if (ev.target === velo) velo.remove(); };
  velo.querySelector('#trn-sc-no').onclick = () => velo.remove();
  velo.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { velo.remove(); trnConversazione(g[Number(b.dataset.g)].convs); });
}
// Per provare (Ignazio 30/09: «quando ricarico la pagina mi parta direttamente dalla chiacchierata»): aprendo l'app con #chiacchierata in fondo
// all'indirizzo, dopo l'accesso, se sei Admin (o in locale), si va da soli a Training → Contattare → la telefonata. Per gli altri non fa niente.
async function trnProvaDiretta() {
  if (location.hash !== '#chiacchierata' || !ST.utente || !(trnInLocale() || eAdmin())) return;
  ST.tab = 'training';
  await mostraTab();
  trnApriPercorso('contattare');
  const b = document.querySelector('[data-conv]');
  if (b) b.click();
}
// Solo Admin: una frase in più che il candidato potrebbe dire in quel punto (Ignazio 30/09: «le obiezioni, io ne so a centinaia»). Arriva nello stesso posto delle
// correzioni (`training_correzioni`, `visto.quale` = «nuova frase del candidato»); le risposte e i rimedi per quella frase li scrive poi Claude dal manuale.
function trnNuovaVariante(carta, visto, nome) {
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio trn-corr"><h3>Un'altra frase di ${esc(nome)}</h3>
    <p>Al posto di: «${esc(visto.domanda || '')}»</p>
    <div class="campo"><textarea id="trn-nv-frase" rows="3" maxlength="500" placeholder="Cosa può dire ${esc(nome)} qui?"></textarea></div>
    <div class="trn-corr-motivi">${['Gentile', 'Media', 'Dura'].map(l => `<button data-l="${l}">${l}</button>`).join('')}</div>
    <div class="campo"><textarea id="trn-nv-note" rows="2" maxlength="500" placeholder="Come reagisce, cosa lo preoccupa (se vuoi)"></textarea></div>
    <button class="primario" id="trn-nv-invia" disabled>Salva la frase</button><button class="link" id="trn-nv-no">Annulla</button></div>`;
  document.body.appendChild(velo);
  let livello = null;
  const frase = velo.querySelector('#trn-nv-frase'), note = velo.querySelector('#trn-nv-note'), invia = velo.querySelector('#trn-nv-invia');
  const pronto = () => { invia.disabled = !frase.value.trim(); };
  frase.oninput = pronto;
  velo.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { livello = livello === b.dataset.l ? null : b.dataset.l; velo.querySelectorAll('[data-l]').forEach(x => x.classList.toggle('scelto', x.dataset.l === livello)); });
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  velo.querySelector('#trn-nv-no').onclick = chiudi;
  invia.onclick = async () => {
    invia.disabled = true;
    const r = await dbq('training: nuova frase', supa.from('training_correzioni').insert({ user_id: ST.utente.id, carta: carta.id, motivo: null,
      testo: frase.value.trim(), visto: { ...visto, livello, note: note.value.trim() || null } }));
    if (r.error) { pronto(); return mostraToast('Frase non salvata: riprova.'); }
    chiudi(); mostraToast('Frase salvata: la scrivo con le sue risposte.');
  };
}
// il colore di «come si sente»: dal verde (sereno) al giallo al rosso (sta per chiudere), secondo la tensione da 0 a 1
const trnColoreUmore = t => (t < 0.5 ? `color-mix(in srgb, var(--proposta-tinta) ${Math.round(t * 200)}%, var(--ok-tinta))` : `color-mix(in srgb, var(--pericolo-tinta) ${Math.round((t - 0.5) * 200)}%, var(--proposta-tinta))`);
function trnConversazione(convs) {
  if (trnSoloGuardo()) return trnAvvisoSoloGuardo();
  let conv = convs[0], st = null, nome = '';
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto trn-sessione trn-rp"><div class="trn-ses-testa"><button class="trn-x" aria-label="Chiudi">${ic('chiudi')}</button><div class="trn-ses-titolo">${esc(convs[0].foglio || 'Telefonata di prova')}</div></div>
    <div class="trn-rp-chat"></div><div class="trn-rp-fondo"></div></div>`;
  document.body.appendChild(velo);
  const foglio = velo.querySelector('.foglio'), chat = velo.querySelector('.trn-rp-chat'), fondo = velo.querySelector('.trn-rp-fondo');
  const chiudi = () => { velo.remove(); if (ST.tab === 'training') disegnaTraining(); };
  velo.querySelector('.trn-x').onclick = chiudi;
  let cv = conv;
   // la conversazione col nome scelto al posto di {nome}
  // prima tre domande, una alla volta (più vero: hai un nome, un lavoro, una storia): come si chiama, che lavoro fa, se l'hai già contattato.
  // Per ora c'è solo il dipendente, che non è mai stato contattato: gli altri si aggiungono un po' alla volta (Ignazio 29/09: «parti in progressione»).
  const prossimamente = t => `<button disabled class="trn-rp-presto">${esc(t)}<small>in arrivo</small></button>`;
  // La persona che chiami (Ignazio 30/09): non un nome inventato ma uno della tua lista, come un'esercitazione con uno che poi chiamerai davvero.
  // Si sceglie dalla lista (o si cerca scrivendo); se nella scheda manca il sesso si chiede lì e si salva; se è una donna, si chiede se è mamma (gli impegni in più cambiano).
  let donna = false, mamma = false, contatto = null;
  const nomeCar = c => (donna && c.k === 'schietto' ? 'schietta' : c.nome.toLowerCase());   // «è schietta»
  const fem = t => (donna ? MB21Training.rpAlFemminile(t) : t);   // le parole dell'umore («infastidito») al femminile
  const scegliNome = () => {
    st = null; contatto = null; donna = false; mamma = false;
    chat.innerHTML = '';
    fondo.innerHTML = `<div class="trn-chiede">${esc(convs[0].domanda_nome || 'Chi stai per chiamare?')}</div>
      <div class="campo"><input id="trn-rp-cerca" maxlength="30" placeholder="Cerca nella tua lista" autocomplete="off"></div>
      <div class="trn-risposte" id="trn-rp-elenco"></div>
      <button class="link" id="trn-rp-scrivi">Non è nella lista: scrivo un nome</button>`;
    const campo = fondo.querySelector('#trn-rp-cerca'), elenco = fondo.querySelector('#trn-rp-elenco');
    let giro = 0;
    const cerca = async () => {
      const mio = ++giro, q = campo.value.replace(/[%_*\\,()]/g, ' ').trim();
      let rich = supa.from('contatti').select('id, nome, sesso, lavoro').eq('user_id', ST.utente.id).is('eliminato_il', null).or('categoria.is.null,categoria.neq.Archiviato');
      rich = q ? rich.ilike('nome', `%${q}%`).order('nome') : rich.order('creato_il', { ascending: false });
      const { data, error } = await dbq('contatti per il role play', rich.limit(8));
      if (mio !== giro) return;
      const lista = error ? [] : data || [];
      elenco.innerHTML = lista.length ? lista.map((c, i) => `<button data-i="${i}">${esc(c.nome)}</button>`).join('') : `<p class="sotto">${q ? 'Nessuno con questo nome.' : 'La tua lista è ancora vuota.'}</p>`;
      elenco.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const c = lista[Number(b.dataset.i)]; contatto = c; nome = primoNome(c.nome); donna = c.sesso === 'F'; dopoPersona(); });
    };
    let t = null;
    campo.oninput = () => { clearTimeout(t); t = setTimeout(cerca, 250); };
    cerca();
    fondo.querySelector('#trn-rp-scrivi').onclick = scriviNome;
  };
  const scriviNome = () => {
    fondo.innerHTML = `<div class="trn-chiede">Come si chiama la persona che chiami?</div>
      <div class="campo"><input id="trn-rp-nome" maxlength="20" placeholder="Il nome, per esempio Mario" autocomplete="off" value="${esc(nome)}"></div>
      <button class="primario" id="trn-rp-avanti">Avanti</button><button class="link" id="trn-rp-indietro">‹ Torna alla lista</button>`;
    const campo = fondo.querySelector('#trn-rp-nome'), av = fondo.querySelector('#trn-rp-avanti');
    const pronto = () => { av.disabled = !campo.value.trim(); };
    campo.oninput = pronto; pronto();
    av.onclick = () => { nome = campo.value.trim(); contatto = { nome, sesso: null, lavoro: null, scritto: true }; dopoPersona(); };
    fondo.querySelector('#trn-rp-indietro').onclick = scegliNome;
  };
  // uomo o donna: se la scheda lo sa, non si chiede
  const dopoPersona = () => {
    if (contatto.sesso) return chiediMamma();
    fondo.innerHTML = `<div class="trn-chiede">${esc(nome)} è un uomo o una donna?</div><div class="trn-risposte"><button data-s="M">Un uomo</button><button data-s="F">Una donna</button></div>
      <button class="link" id="trn-rp-indietro">‹ Cambia persona</button>`;
    fondo.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => {
      contatto.sesso = b.dataset.s;
      if (contatto.id) { const { error } = await dbq('sesso', supa.from('contatti').update({ sesso: contatto.sesso }).eq('id', contatto.id)); if (error) mostraToast('Il sesso non è stato salvato nella scheda.'); }   // così lo ritrovi anche nella scheda
      donna = contatto.sesso === 'F'; chiediMamma();
    });
    fondo.querySelector('#trn-rp-indietro').onclick = scegliNome;
  };
  const chiediMamma = () => {
    if (!donna) { mamma = false; return dopoMamma(); }
    fondo.innerHTML = `<div class="trn-chiede">${esc(nome)} ha dei figli piccoli?</div><div class="trn-risposte"><button data-m="1">Sì, è mamma<small>ha impegni in più: bambini, scuola, orari</small></button><button data-m="0">No</button></div>
      <button class="link" id="trn-rp-indietro">‹ Cambia persona</button>`;
    fondo.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mamma = b.dataset.m === '1'; dopoMamma(); });
    fondo.querySelector('#trn-rp-indietro').onclick = scegliNome;
  };
  // il lavoro: se la scheda lo sa (dipendente / autonomo) non si chiede
  const dopoMamma = () => {
    if (!convs.some(x => x.profilo)) { conv = convs[0]; return scegliCarattere(); }
    const noto = { dipendente: 'dipendente', autonomo: 'imprenditore' }[contatto.lavoro];
    if (noto && convs.some(x => x.profilo === noto)) { profilo = noto; return scegliPassato(); }
    scegliLavoro();
  };
  let profilo = null;
  const scegliLavoro = () => {
    const previsti = [['imprenditore', 'È un imprenditore o un libero professionista'], ['dipendente', 'È un lavoratore dipendente'], ['presentato', "Me l'ha presentato qualcuno"]];
    fondo.innerHTML = `<div class="trn-chiede">Che lavoro fa ${esc(nome)}?</div><div class="trn-risposte">
      ${previsti.map(([k, t]) => { const c = convs.find(x => x.profilo === k); return c ? `<button data-p="${k}">${esc(fem(c.profilo_testo || t))}</button>` : prossimamente(t); }).join('')}</div>
      <button class="link" id="trn-rp-indietro">‹ Cambia persona</button>`;
    fondo.querySelectorAll('[data-p]').forEach(b => b.onclick = async () => {
      profilo = b.dataset.p;
      // il lavoro detto qui si riscrive anche nella scheda del contatto (Ignazio 30/09: «inserendo quel dato, deve riscriversi sulla scheda»): dipendente → dipendente, imprenditore o libero professionista → autonomo
      const lavoro = { dipendente: 'dipendente', imprenditore: 'autonomo' }[profilo];
      if (lavoro && contatto && contatto.id && !contatto.lavoro) {
        const { error } = await dbq('lavoro', supa.from('contatti').update({ lavoro }).eq('id', contatto.id));
        if (error) mostraToast('Il lavoro non è stato salvato nella scheda.'); else contatto.lavoro = lavoro;
      }
      scegliPassato();
    });
    fondo.querySelector('#trn-rp-indietro').onclick = scegliNome;
  };
  // «già contattato in passato?»: ogni risposta porta alla sua conversazione (manuale pag. 12 per chi era già stato sentito)
  const scegliPassato = () => {
    const con = flag => convs.find(x => x.profilo === profilo && !!x.contattato === flag);
    fondo.innerHTML = `<div class="trn-chiede">L'hai già contattato in passato?</div><div class="trn-risposte">
      ${con(false) ? '<button id="trn-rp-no">No, è la prima volta</button>' : prossimamente('No, è la prima volta')}
      ${con(true) ? '<button id="trn-rp-si">Sì, ci eravamo già sentiti</button>' : prossimamente('Sì, ci eravamo già sentiti')}</div>
      <button class="link" id="trn-rp-indietro">‹ Indietro</button>`;
    const via = flag => { conv = con(flag); scegliCarattere(); };
    const no = fondo.querySelector('#trn-rp-no'), si = fondo.querySelector('#trn-rp-si');
    if (no) no.onclick = () => via(false);
    if (si) si.onclick = () => via(true);
    fondo.querySelector('#trn-rp-indietro').onclick = contatto && contatto.lavoro ? scegliNome : scegliLavoro;
  };
  // com'è la persona: cambia le frasi, quanti errori regge, da che umore parte (Ignazio 30/09); ogni voce dice la sua difficoltà
  let carattere = null;
  const scegliCarattere = () => {
    if (conv.carattere_fisso) { carattere = conv.carattere_fisso; return parti(); }   // la telefonata del partner nuovo: una sola storia semplice, con uno cordiale
    fondo.innerHTML = `<div class="trn-chiede">Com'è ${esc(nome)} di carattere?</div><div class="trn-risposte">
      ${MB21Training.CARATTERI.map(c => `<button data-c="${c.k}">${esc(donna && c.k === 'schietto' ? 'Schietta' : c.nome)} · ${esc(c.livello)}<small>${esc(c.sotto)}</small></button>`).join('')}</div>
      <button class="link" id="trn-rp-indietro">‹ Indietro</button>`;
    fondo.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { carattere = b.dataset.c; parti(); });
    fondo.querySelector('#trn-rp-indietro').onclick = convs.some(x => x.profilo) ? scegliPassato : scegliNome;
  };
  const parti = () => {
    cv = MB21Training.rpPersona(conv, nome, donna);   // il nome vero e, per una donna, le parole al femminile
    st = MB21Training.rpNuova(cv, null, carattere, mamma); cv = st.conv; disegna();   // cv = quello con le frasi pescate (varianti)
  };
  // com'è andata ogni prova (tabella training_prove_rp), per vedere dove si sbaglia di più: dal 24/10 (nota 085) ognuno salva le sue, l'Admin le vede tutte
  const registra = () => {
    if (!ST.utente) return;   // nota 085: per tutti, ognuno le sue (le regole di accesso della migrazione 20261024192500)
    const sbagliati = [...new Set(st.giro.filter(g => !g.giusta).map(g => (cv.scambi[g.scambio] && cv.scambi[g.scambio].id) || g.scambio + 1))];   // il nome dello scambio («tempo»), perché a ogni telefonata l'ordine cambia
    dbq('training: prova conversazione', supa.from('training_prove_rp').insert({ user_id: ST.utente.id, conversazione: cv.id, carattere: st.car,
      esito: st.fine === 'ok' ? 'ok' : 'chiusa', agganciato: !!st.agganciato, scambi: st.i, passi_falsi: st.giro.filter(g => !g.giusta).length, sbagliati }));
  };
  const btn = (n) => trnCorreggi(n, 'Correggi');
  const disegna = () => {
    const righe = [];   // ogni frase che si può correggere: quella del candidato e la risposta giusta (Ignazio 29/09)
    const arr = x => (Array.isArray(x) ? x : [x]);
    const cid = j => `${cv.id}#${cv.scambi[j].id || j + 1}`;   // le frasi si riconoscono dal nome dello scambio («tempo»), perché a ogni telefonata l'ordine cambia
    const nota = j => {
      righe.push({ carta: cid(j), visto: { dove: 'conversazione', titolo: 'Correggi la spiegazione', domanda: arr(cv.scambi[j].candidato).join(' '), scelta: cv.scambi[j].perche, quale: 'spiegazione' } });
      return `<div class="trn-esito no"><b>${esc(arr(cv.scambi[j].candidato).join(' '))}</b>${esc(cv.scambi[j].perche)}${trnFonte(cv.scambi[j])}${btn(righe.length - 1)}</div>`; };
    // i fumetti: se il candidato dice più frasi di fila (la reazione e la frase dopo) sono un fumetto solo, con le frasi staccate (Ignazio 30/09)
    // ogni fumetto del candidato dice come si sente in quel momento (Ignazio 30/09: «l'impatto di quello che sta passando Mario»): dipende dai passi falsi fatti fin lì
    const eventi = [], umoreDopo = n => MB21Training.rpTensione(st, n);   // la tensione: 0 sereno … 1 sta per chiudere
    let errori = (st.base || 0) * MB21Training.RP_CALMA;   // i passi falsi pesati: quelli sbagliati salgono, le risposte giuste scaldano
    for (let j = 0; j <= Math.min(st.i, cv.scambi.length - 1); j++) {
      eventi.push({ chi: 'lui', j, frasi: arr(cv.scambi[j].candidato), principale: true, um: umoreDopo(errori) });
      st.giro.forEach((g, gi) => {
        if (g.scambio !== j) return;
        eventi.push({ chi: 'io', j, frasi: [g.testo], giusta: g.giusta, rec: g.recupero, us: !!g.uscita });
        if (g.giusta && !g.uscita) { errori = MB21Training.rpColpiDopo(errori, true); return; }
        if (g.uscita) { errori = MB21Training.rpColpiDopo(errori, g.giusta); eventi.push({ chi: 'lui', j, frasi: arr(g.giusta ? st.uscita.ok : g.reazione), um: umoreDopo(errori), us: true }); }
        else if (!g.giusta) {
          errori = MB21Training.rpColpiDopo(errori, false); eventi.push({ chi: 'lui', j, frasi: arr(g.reazione), um: umoreDopo(errori) });
          if (gi === st.uscitaDopo) eventi.push({ chi: 'lui', j, frasi: arr(st.uscita.candidato), um: 1, us: true });   // al colpo di troppo esce con la sua frase (Ignazio 30/09)
        }
      });
    }
    const ult = cv.scambi.length - 1;
    if (st.fine === 'ok') eventi.push({ chi: 'lui', j: ult, frasi: arr(cv.chiusura), um: umoreDopo(errori) });
    if (st.fine === 'chiusa') eventi.push({ chi: 'lui', j: Math.min(st.i, ult), frasi: arr(cv.saluto), um: MB21Training.UMORI.length - 1 });
    const gruppi = [];
    eventi.forEach(e => { const u = gruppi[gruppi.length - 1]; if (u && u.chi === 'lui' && e.chi === 'lui') { u.frasi.push(...e.frasi); u.j = e.j; u.um = e.um; if (e.us) u.us = true; if (e.principale) { u.principale = true; u.primo = e.j; } } else gruppi.push({ ...e, frasi: [...e.frasi], primo: e.j, tutti: [e] }); });
    let h = '';
    gruppi.forEach(g => {
      const pezzi = g.frasi.map(t => `<p>${esc(t)}</p>`).join('');
      if (g.chi === 'lui') {
        righe.push({ carta: g.us ? `${cv.id}#u` : cid(g.primo), visto: { dove: 'conversazione', titolo: `Correggi ${nome}`, domanda: arr(cv.scambi[g.primo].candidato).join(' '), scelta: g.frasi.join(' / '), quale: g.us ? 'lui, frase di uscita' : 'lui' } });
        const v = g.principale ? (righe.push({ carta: cid(g.primo), visto: { dove: 'conversazione', titolo: `Un'altra frase di ${nome}`, domanda: arr(cv.scambi[g.primo].candidato).join(' '), quale: 'nuova frase del candidato' } }), righe.length - 1) : -1;
        h += `<div class="trn-rp-b lui"><small>${esc(nome)} · <span class="trn-rp-sente" style="background:${trnColoreUmore(g.um)}">${esc(fem(MB21Training.UMORI[MB21Training.rpUmoreDa(g.um)]))}</span></small>${pezzi}${btn(righe.length - (v >= 0 ? 2 : 1))}${v >= 0 && eAdmin() ? `<button class="trn-correggi" data-variante="${v}">+ Un'altra frase di ${esc(nome)}</button>` : ''}</div>`;
      } else {
        const q = (g.rec ? 'recupero, ' : '') + (g.giusta ? 'risposta giusta' : 'risposta sbagliata');
        righe.push({ carta: (g.us ? `${cv.id}#u` : cid(g.j)) + (g.rec ? 'r' : ''), visto: { dove: 'conversazione', titolo: `Correggi la ${g.rec ? 'risposta per rimediare' : g.giusta ? 'risposta giusta' : 'risposta sbagliata'}`, domanda: arr(cv.scambi[g.j].candidato).join(' '), scelta: g.frasi[0], giusta: g.giusta, quale: q } });
        h += `<div class="trn-rp-b io"><small>Tu</small>${pezzi}${btn(righe.length - 1)}</div>`;
      }
    });
    // le spiegazioni del manuale non si vedono durante la chiacchierata (Ignazio 30/09: leggerle a metà toglie il gusto): solo alla fine,
    // per i passi in cui hai sbagliato
    const rivedi = [...new Set(st.giro.filter(g => !g.giusta && !g.uscita).map(g => g.scambio))].sort((x, y) => x - y);
    const uscitaSbagliata = st.uscita && st.giro.some(g => g.uscita && !g.giusta);
    const notaUscita = () => { righe.push({ carta: `${cv.id}#u`, visto: { dove: 'conversazione', titolo: 'Correggi la spiegazione', domanda: st.uscita.candidato, scelta: st.uscita.perche, quale: 'spiegazione' } });
      return `<div class="trn-esito no"><b>${esc(st.uscita.candidato)}</b>${esc(st.uscita.perche)}${btn(righe.length - 1)}</div>`; };
    if (st.fine && (rivedi.length || uscitaSbagliata)) h += `<h4 class="trn-rp-manuale">Cosa suggerisce il manuale, dove hai sbagliato</h4>${rivedi.map(nota).join('')}${uscitaSbagliata ? notaUscita() : ''}`;
    chat.innerHTML = h;
    chat.querySelectorAll('[data-variante]').forEach(b => b.onclick = () => { const r = righe[Number(b.dataset.variante)]; trnNuovaVariante({ id: r.carta }, r.visto, nome); });
    trnCollegaFonte(chat);
    chat.querySelectorAll('[data-correggi]').forEach(b => b.onclick = () => { const r = righe[Number(b.dataset.correggi)]; trnFoglioCorreggi({ id: r.carta }, r.visto, b); });
    if (st.fine) {
      if (!st.registrata) { st.registrata = true; registra(); }
      const sbagli = st.giro.filter(g => !g.giusta).length;
      const posto = MB21Training.CARATTERI.findIndex(c => c.k === carattere), su = !conv.carattere_fisso && st.fine === 'ok' && sbagli <= 1 ? MB21Training.CARATTERI[posto + 1] : null, giu = !conv.carattere_fisso && st.fine === 'chiusa' && posto > 0 ? MB21Training.CARATTERI[posto - 1] : null;
      fondo.innerHTML = `<div class="trn-esito ${st.fine === 'ok' ? 'si' : 'no'}"><b>${st.fine === 'ok' ? esc(cv.esito_ok || `Appuntamento fissato con ${nome}`) : cv.esito_no ? esc(cv.esito_no) : 'Contatto perso'}</b>
        ${st.fine === 'ok' ? `${st.i} ${st.i === 1 ? 'scambio' : 'scambi'} su ${cv.scambi.length}, ${sbagli === 0 ? 'nessun passo falso' : sbagli === 1 ? '1 passo falso' : sbagli + ' passi falsi'}${st.agganciato ? ', e lo hai agganciato mentre stava uscendo' : ''}.`
          : `Hai fatto ${st.i} ${st.i === 1 ? 'scambio' : 'scambi'} su ${cv.scambi.length}; con ${sbagli} passi falsi ${esc(nome)} non c'era più.`}</div>
        ${su ? `<button class="primario" id="trn-rp-su">Più difficile: ${esc(nome)} è ${esc(nomeCar(su))}</button><button class="trn-secondo" id="trn-rp-ancora">Riprova con ${esc(nome)} com'è</button>`
          : `<button class="primario" id="trn-rp-ancora">Riprova con ${esc(nome)}</button>${giu ? `<button class="trn-secondo" id="trn-rp-giu">Più facile: ${esc(nome)} è ${esc(nomeCar(giu))}</button>` : ''}`}
        <button class="trn-secondo" id="trn-rp-altro">Cambia persona o carattere</button><button class="link" id="trn-rp-esci">Chiudi</button>`;
      fondo.querySelector('#trn-rp-ancora').onclick = () => { parti(); foglio.scrollTo({ top: 0 }); };
      // il livello sale da solo: se è andata bene (al massimo un passo falso) si propone il carattere dopo; se il candidato ha chiuso, si può scendere (Ignazio 30/09)
      const passa = c => { carattere = c.k; parti(); foglio.scrollTo({ top: 0 }); };
      if (su) fondo.querySelector('#trn-rp-su').onclick = () => passa(su);
      if (giu) fondo.querySelector('#trn-rp-giu').onclick = () => passa(giu);
      fondo.querySelector('#trn-rp-altro').onclick = () => { scegliNome(); foglio.scrollTo({ top: 0 }); };
      fondo.querySelector('#trn-rp-esci').onclick = chiudi;
    } else {
      // nessuna frase sopra le risposte, mai (Ignazio 30/09: dopo un errore tocca a te rimettere la discussione sulla strada giusta; poi anche «Cosa rispondi»)
      fondo.innerHTML = `<div class="trn-risposte">${MB21Training.rpRisposte(st).map(r => `<button data-r="${r.k}">${esc(r.testo)}</button>`).join('')}</div>`;
      fondo.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { st = MB21Training.rpScegli(st, Number(b.dataset.r)); disegna(); });
    }
    foglio.scrollTo({ top: foglio.scrollHeight, behavior: mvScorre() });
  };
  scegliNome();
}

function trnApriCarta(id, cap, punto, carta, visto) {   // carta/visto: se si arriva da una carta del Ripasso, l'Admin trova qui «Correggi» (07/10, nota Training 016)
  let testa, corpo, colore;
  if (id === 'manuale') {
    colore = TRN_LIBRI;
    testa = trnTesta('file', 'Network 21 · arriva con lo Starter Pack', 'Il Manuale di Avvio');
    corpo = `<p>Capitolo per capitolo: le pagine e di cosa parlano.</p>${TRN.voci.filter(c => c.tipo === 'manuale').map(c =>
      `<div class="trn-cap"><span class="trn-pag">${esc(c.pagine)}</span><div><b>${esc(c.titolo)}</b><small>${esc(c.sintesi)}</small></div></div>`).join('')}`;
  } else {
    const c = TRN.voci.find(x => x.id === id);
    if (!c) return;
    const s = TRN.cat.settori.find(x => c.settori.includes(x.nome));
    colore = c.tipo === 'libro' ? TRN_LIBRI : s ? s.colore : 'var(--testo-soft)';
    if (c.tipo === 'manuale') {
      testa = trnTesta('file', `Manuale di Avvio · ${c.pagine.includes('-') ? 'pagine' : 'pagina'} ${c.pagine}`, c.titolo);
      corpo = `<p class="trn-testo">${esc(c.sintesi)}</p>
        <div class="trn-dove">${ic('file')} Nel Manuale di Avvio, ${c.pagine.includes('-') ? 'pagine' : 'pagina'} ${esc(c.pagine)}</div>`;
    } else if (c.tipo === 'traccia') {
      testa = trnTesta('audio', MB21Training.dove(c) || 'Traccia', c.titolo);
      const meta = [c.autore, c.minuti ? c.minuti + ' minuti' : null].filter(Boolean).map(esc).join(' · ');
      // dal 29/09 (Ignazio: «una palpardella che le persone non leggeranno mai»; «le altre parti invogliano a non ascoltare la traccia»): dalla
      // carta si vedono solo i punti che rispondono alla sua domanda (`fonte.pt`, o la voce), niente altro; l'insieme degli appunti resta in Studia
      const az = c.appunti, zs = (az && az.sezioni) || [], zc = punto && zs.find(z => z.titolo === punto.sezione);
      const vc = zc && ((punto.voce && zc.voci.find(v => v.titolo === punto.voce)) || zc.voci[punto.vi]);
      const dove = c.link ? `<a class="trn-dove" href="${esc(c.link)}" target="_blank" rel="noopener">${ic('audio')} Apri nel BSM ›</a>`
        : c.sezione ? `<div class="trn-dove">${ic('audio')} Nel BSM, sezione «${esc(c.sezione)}»${c.pack ? `, pack «${esc(c.pack)}»` : ''}</div>` : '';
      if (punto) {
        const sel = vc && punto.pt && punto.pt.length ? punto.pt.filter(i => vc.punti[i] !== undefined) : null;
        const ridotta = vc && sel && sel.length ? { punti: sel.map(i => vc.punti[i]), lezioni: (vc.lezioni || []).filter(i => sel.includes(i)).map(i => sel.indexOf(i)),
          citazioni: (vc.citazioni || []).filter(i => sel.includes(i)).map(i => sel.indexOf(i)) } : vc;
        corpo = `${meta ? `<div class="trn-meta">${meta}</div>` : ''}${dove}
          ${vc ? `<div class="trn-appunti"><div class="sh-etichetta">Per questa carta</div>${trnVocePal({ ...ridotta, titolo: vc.titolo || zc.titolo })}</div>` : ''}
          ${trnLista('Azioni', (punto.az || []).map(i => az && az.azioni && az.azioni[i]).filter(Boolean))}${trnTermini((punto.tr || []).map(i => az && az.termini && az.termini[i]).filter(Boolean))}
          ${!vc && !(punto.az || []).length && !(punto.tr || []).length ? '<p class="trn-testo">Il resto è da ascoltare nella traccia.</p>' : ''}`;
      } else
      corpo = `${meta ? `<div class="trn-meta">${meta}</div>` : ''}
        ${dove}
        ${c.riassunto ? `<h4>Di cosa parla</h4><p class="trn-testo">${esc(c.riassunto)}</p>` : ''}
        ${c.punti ? `<h4>Punti chiave</h4><p class="trn-testo">${esc(c.punti)}</p>` : ''}
        ${c.appunti ? trnAppunti(c.appunti) : ''}
        ${!c.riassunto && !c.punti && !c.appunti ? '<p>Per questa traccia non ci sono ancora il riassunto né gli appunti.</p>' : ''}`;
    } else {
      testa = trnTesta('libro', 'Libro consigliato da Network 21', c.titolo);
      // dal 29/09 (Ignazio): se la carta indica un capitolo («L'immaginazione»), si apre solo quello, con gli appunti; «Tutto il libro» li mostra tutti
      const chiave = t => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
      const solo = cap && c.capitoli ? c.capitoli.filter(x => chiave(x.titolo).includes(chiave(cap)) || chiave(cap).includes(chiave(x.titolo))) : [];
      const capitoli = solo.length ? solo : c.capitoli;
      if (punto && solo.length) {
        // dalla carta: del capitolo solo i punti, le azioni e i termini che rispondono alla domanda (`fonte.pt`, `az`, `tr`), niente altro
        const x = solo[0], da = (v, ii) => (ii || []).map(i => v && v[i]).filter(Boolean);
        corpo = `<div class="trn-meta">${esc(c.autore || '')}${c.solo_n21 ? ' <span class="sh-chiede n21">solo da N21</span>' : ''}</div>
          <div class="trn-appunti"><div class="sh-etichetta">${esc(x.titolo)}</div>
          ${trnLista('Punti', da(x.principi, punto.pt))}${trnLista('Azioni', da(x.da_fare, punto.az))}${trnTermini(da(x.termini, punto.tr))}</div>`;
      } else
      corpo = `<div class="trn-meta">${esc(c.autore || '')}${c.solo_n21 ? ' <span class="sh-chiede n21">solo da N21</span>' : ''}</div>
        ${c.capitoli ? `<h4>${solo.length ? 'Il capitolo, con i suoi appunti' : 'Gli appunti, capitolo per capitolo'}</h4>${capitoli.map(x => x.sezioni && x.sezioni.length ? trnCapitoloPal(x, !!solo.length)
          : `<details class="trn-capitolo"${solo.length ? ' open' : ''}><summary>${esc(x.titolo)}</summary>
          ${(x.principi || []).length ? `<ul>${x.principi.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
          ${(x.da_fare || []).length ? `<div class="trn-dafare"><b>Azioni</b><ul>${x.da_fare.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>` : ''}</details>`).join('')}${solo.length && c.capitoli.length > 1 ? '<button class="trn-secondo" data-tutto>Tutto il libro</button>' : ''}`
          : '<p>Per questo libro non ci sono ancora gli appunti.</p>'}`;
    }
  }
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto trn-foglio" style="--col:${colore}">${testa}<div class="trn-foglio-corpo">${corpo}</div></div>`;
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  velo.querySelector('.trn-x').onclick = chiudi;
  if (carta) {   // nota 085: per tutti
    velo.querySelector('.trn-foglio-corpo').insertAdjacentHTML('beforeend', trnCorreggi('', 'Correggi questa carta'));
    velo.querySelector('[data-correggi]').onclick = ev => trnFoglioCorreggi(carta, { ...visto, quale: 'fonte', titolo: 'Correggi la fonte di questa carta' }, ev.currentTarget);
  }
  const tutto = velo.querySelector('[data-tutto]');
  if (tutto) tutto.onclick = () => { velo.remove(); trnApriCarta(id); };
}
function trnTesta(icona, sopra, titolo) {
  return `<div class="mc-testa trn-testa"><span class="ts-pastiglia trn-pastiglia">${ic(icona)}</span><div><small>${esc(sopra)}</small><b>${esc(titolo)}</b></div>
    <button class="trn-x" aria-label="Chiudi">${ic('chiudi')}</button></div>`;
}
// gli appunti di una traccia: dal 26/09 i PAL nuovi delle note [BSM] (a.sezioni: i punti sezione per sezione, ognuna che si apre; le lezioni
// e le citazioni evidenziate; poi le azioni da fare e i termini); per i PAL vecchi restano capitoli, principi, azioni e frasi
const trnLista = (t, v) => (v && v.length ? `<h5>${t}</h5><ul>${v.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
const trnVocePal = v => `${v.titolo ? `<b class="trn-pal-voce">${esc(v.titolo)}</b>` : ''}<ul>${v.punti.map((x, i) =>
  `<li class="${(v.lezioni || []).includes(i) ? 'lezione' : (v.citazioni || []).includes(i) ? 'citazione' : ''}">${esc(x)}</li>`).join('')}</ul>`;
const trnTermini = v => (v && v.length ? `<h5>Termini</h5><ul class="trn-termini">${v.map(([t, d]) => `<li><b>${esc(t)}</b>${d ? ' — ' + esc(d) : ''}</li>`).join('')}</ul>` : '');
// un capitolo di un libro con il PAL nuovo (note [PAT], 27/09): le voci con lezioni e citazioni evidenziate, poi le azioni e i termini del capitolo
function trnCapitoloPal(x, aperto) {
  return `<details class="trn-capitolo trn-pal"${aperto ? ' open' : ''}><summary>${esc(x.titolo)}</summary>${x.sezioni.map(trnVocePal).join('')}
    ${trnLista('Azioni', x.da_fare)}${trnTermini(x.termini)}</details>`;
}
function trnAppunti(a) {
  const lista = trnLista;
  if (a.sezioni && a.sezioni.length) {
    return `<div class="trn-appunti"><div class="sh-etichetta">Gli appunti</div>
      ${a.sezioni.map((z, i) => `<details class="trn-capitolo trn-pal"${i === 0 ? ' open' : ''}><summary>${esc(z.titolo)}</summary>${z.voci.map(trnVocePal).join('')}</details>`).join('')}
      ${lista('Azioni', a.azioni)}${trnTermini(a.termini)}</div>`;
  }
  return `<div class="trn-appunti"><div class="sh-etichetta">Gli appunti</div>
    ${lista('Capitoli', a.capitoli)}${lista('Principi e tecniche', a.principi)}${lista('Azioni', a.azioni)}${lista('Frasi da ricordare', a.frasi)}</div>`;
}
