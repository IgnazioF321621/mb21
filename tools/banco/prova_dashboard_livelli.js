// Prova della Dashboard «a livelli» (Pagine 040, Ignazio 04/10/2026): il primo livello, le sottopagine, la scheda della persona, l'area, il traguardo.
// Il codice è quello vero (pagina-dashboard.js e i pezzi di index.html), con un finto DOM e dati inventati (tools/design/anteprima_dashboard.js).
// Uso: node tools/banco/prova_dashboard_livelli.js
const assert = require('node:assert/strict');
const P = require('../design/anteprima_dashboard.js');

let ok = 0;
const coda = [];   // le prove girano una dopo l'altra (alcune aspettano una risposta)
function prova(nome, fn) { coda.push([nome, fn]); }
const testo = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const tessere = h => [...h.matchAll(/<(?:button|div) class="lv-tile[^"]*"[^>]*>[\s\S]*?<\/(?:button|div)>/g)].map(m => m[0]);
const titoli = h => tessere(h).map(t => (t.match(/<b>([^<]*)<\/b>/) || [])[1]);

prova('Il primo livello: quattro idee in fila, una domanda ciascuna, con Report e Griglia PM in piccolo', () => {
  const { html } = P.vista('home');
  assert.deepEqual(titoli(html), ['Chi sento oggi?', 'Come sto andando questo mese?', 'Qual è il mio prossimo traguardo?', 'Com\'è andata oggi?']);
  assert.match(html, /Da dove vuoi partire\?/);
  assert.match(html, /Ciao Fiammetta/);
  // «Chi sento oggi?» dice cosa c'è e quante sono, in blu; il resto no
  const chi = tessere(html)[0];
  assert.match(chi, /lv-tile blu/);
  assert.match(chi, /<small>4 da chiudere · 3 da chiamare · fatti 2 di 9<\/small>/);   // tappa 8: la frase corta dell'elenco unico
  assert.match(chi, /<i class="lv-n">7<\/i>/);
  assert.doesNotMatch(tessere(html)[1], /lv-tile blu/);
  assert.match(tessere(html)[1], /ottobre · restano 28 giorni · VPG 48 al giorno/);
  assert.match(tessere(html)[3], /Il tuo giorno: da scrivere stasera/);
  assert.match(html, /id="ds-altro">[\s\S]*? Report<\/button><button id="ds-griglia">[\s\S]*? Griglia PM · da impostare<\/button>/);   // nota 081, punto 9: la scritta del Report
});

prova('La sera «Com\'è andata oggi?» sale in cima, in blu, finché il giorno non è scritto (dalle 20)', () => {
  P.impostaOra('21:00');
  let h = P.vista('home').html;
  assert.equal(titoli(h)[0], 'Com\'è andata oggi?');
  assert.match(tessere(h)[0], /lv-tile blu/);
  assert.match(tessere(h)[0], /È ora: scrivi cosa hai fatto oggi/);
  // il giorno scritto: torna al suo posto
  const m = P.avvia(); P.carica(m); m.DS.dati.ultimoCheck = P.OGGI; m.LV.vista = 'home'; m.disegnaOggi();
  assert.equal(titoli(P.app.innerHTML)[3], 'Com\'è andata oggi?');
  assert.match(tessere(P.app.innerHTML)[3], /Il tuo giorno è scritto/);
  P.impostaOra('12:00');
  h = P.vista('home').html;
  assert.equal(titoli(h)[3], 'Com\'è andata oggi?');
});

prova('Il traguardo sulla tessera: il gradino più vicino, non per forza il primo', () => {
  // 100 VP fatti, 2 iscritti fatti, CEP no: al Pacesetter manca 1 solo passo (il CEP), al Leader 1° livello due (WES e CEP)
  const { html } = P.vista('home', { vp: 150, sponsor: 2, cep: false });
  assert.match(tessere(html)[2], /Pacesetter: ti manca 1 passo/);
  const m = P.vista('home', { vp: 40, sponsor: 0, cep: false }).m;
  assert.match(m.fraseTraguardo(m.percorsoDash()), /ti mancano \d passi/);
});

prova('Il nuovo parte dal suo avvio: la tessera in blu, niente tessere grigie spente, il consiglio per sentire sponsor o upline una volta sola (verifica Dashboard, tappa 1)', () => {
  const { html } = P.vista('home', { nuovo: true });
  assert.deepEqual(titoli(html), ['Il mio avvio', 'Chi sento oggi?']);
  assert.match(tessere(html)[0], /lv-tile blu/);
  assert.match(tessere(html)[0], /Fatti 3 passi su 14 · prossimo: Network 21/);
  assert.doesNotMatch(html, /lv-tile ghost/);
  assert.ok((html.match(/<div class="avv-consiglio">/g) || []).length <= 1, 'il consiglio non è doppio');
  assert.doesNotMatch(titoli(html).join('|'), /Com'è andata oggi/);   // il nuovo non scrive ancora il suo giorno
});

prova('Chi sento oggi? (tappa 6): un elenco solo, prima da chiudere poi si contatta, il motivo davanti, un conto solo', () => {
  const h = P.vista('oggi').html;
  assert.deepEqual([...h.matchAll(/data-lv-persona="([^"]+)"/g)].map(m => m[1]), ['conf|k1', 'rio|r1', 'rio|r2', 'ds|d1', 'coda|c1', 'coda|c2', 'coda|c3']);
  assert.match(h, /<div class="lv-dom">Prima si chiude ciò che è aperto<\/div>[\s\S]*<div class="lv-dom">Poi si contatta \(nomi in coda o scelte personali\)<\/div>/);
  assert.match(h, /<b>Laura Ferri<\/b><small>Telefonata · Mai contattato<\/small>/);
  assert.match(h, /<b>Rosa Aprile<\/b><small>Riordino · Nutrilite · Daily<\/small>/);
  assert.match(h, /<small>Dare Seguito · scaduto da 3 giorni<\/small>/);   // la fase uguale al motivo non si ripete
  assert.match(h, /<small>Conferma · /);
  assert.match(h, /<div class="sotto">[^<]*· fatti 2 di 9<\/div>/);   // 2 esiti di oggi, 7 ancora da fare
  assert.doesNotMatch(h, /id="sez-|class="lv-riga-apri/);
});

prova('La persona: la stessa scheda per tutti, col motivo in alto; il motivo cambia gli esiti', () => {
  let h = P.vista('persona', { persona: 'coda|c1' }).html;
  assert.match(h, /<span class="lv-chip">Telefonata<\/span><\/div><h1[^>]*>Laura Ferri<\/h1><div class="sotto">Mai contattato<\/div><div class="posto-prompt" data-prompt-posto="c1"><\/div><div class="lv-scheda">/);   // nota 238: il posto della riga «Prompt»
  assert.match(h, /‹ Chi sento oggi\?/);
  assert.match(h, /class="contatta"/);
  assert.match(h, /data-bottone=/);   // gli esiti della telefonata
  // un cliente che si richiama: un altro motivo
  assert.match(P.vista('persona', { persona: 'coda|c2' }).html, /<span class="lv-chip">Telefonata<\/span>[\s\S]*?<div class="sotto">Sentito 3 giorni fa · telefonata · Richiamare<\/div>/);
  // la conferma: Confermato · Sposta · Annullato (nuovo) · Non risponde
  h = P.vista('persona', { persona: 'conf|k1' }).html;
  assert.match(h, /<span class="lv-chip">Conferma<\/span>[\s\S]*?<div class="sotto">Da confermare · /);
  assert.deepEqual([...h.matchAll(/data-conferma="(\w+)"/g)].map(m => m[1]), ['si', 'sposta', 'annulla', 'nr']);
  assert.match(h, /class="no" data-conferma="annulla"[^>]*><span>Annullato<\/span><\/button>/);
  // nota 117 (28/10): le scelte della conferma stanno nella tendina «Scegli ▾» (tendina5Html), non più in una griglia di tasti
  assert.match(h, /L'appuntamento è confermato\?<\/div><div class="tnd5"><button type="button" class="sel5" data-tnd5><small>Scegli<\/small><em>▾<\/em><\/button><div class="ag-scelte tendina5" ><button type="button" data-conferma="si"/);
  assert.doesNotMatch(h, /conf-bottoni/);
  // il riordino: Ordine · Richiamare, poi Non risponde · Telefono spento · Nessun ordine
  h = P.vista('persona', { persona: 'rio|r1' }).html;
  assert.match(h, /<span class="lv-chip">Riordino<\/span>[\s\S]*?<div class="sotto">Nutrilite · Daily<\/div>/);
  assert.doesNotMatch(h, />Appuntamento<\/button>/);
  assert.ok(h.indexOf('Non risponde') < h.indexOf('Telefono spento') && h.indexOf('Telefono spento') < h.indexOf('Nessun ordine'));
  assert.match(h, /data-riordino-esito="No Interesse"[^>]*><span>Nessun ordine<\/span><\/button>/);
  // nota 192 (Ignazio 11/11: gli esiti nella tendina a discesa): le stesse voci, nello stesso ordine, dentro «Com'è andata?» + tendina (prima T7b: una fila di tasti)
  assert.match(h, /<div class="come-andata">Com'è andata\?<\/div>\s*<div class="tnd5"><button type="button" class="sel5" data-tnd5><small>Scegli l'esito<\/small>/);
  assert.match(h, /<button type="button" data-riordino-spento="r1"><span>Telefono spento<\/span><\/button><button type="button" class="no" data-riordino-esito="No Interesse"[^>]*><span>Nessun ordine<\/span><\/button><\/div><\/div>/);
  assert.match(P.stile, /\.bottoni \.coppia \{ flex: 1 1 100%; display: flex; gap: 8px; \}/);   // «Nessun ordine» salva «No Interesse»: il cliente torna, l'app chiede tra quanti giorni
});

prova('Tappa 8: via il codice delle 5 righe che si aprivano (aperteDash, contiOggi, fraseOggi); la Home e l\'elenco leggono lo stesso elencoDiOggi', () => {
  const fs = require('node:fs'), path = require('node:path');
  const dash = fs.readFileSync(path.join(__dirname, '../../pagina-dashboard.js'), 'utf8');
  assert.doesNotMatch(dash, /aperteDash|apertaRigaDash|cambiaRigaDash|CHIAVE_APERTE|contiOggi|totaleOggi|fraseOggi/);
  assert.equal((dash.match(/elencoDiOggi\(\)/g) || []).length, 4);   // la funzione, la Home, «Chi sento oggi?», il numero sull'icona (nota 132)
});

prova('Tappa 7: una scheda sola per ogni motivo — stessa testata (motivo, nome, riga di sotto), cambiano solo i tasti', () => {
  const testata = (h, chip, nome) => assert.match(h, new RegExp(`<span class="lv-chip">${chip}</span></div><h1[^>]*>${nome}(<span[^>]*>[^<]*</span>)?</h1><div class="sotto">[^<]+</div>(<div class="posto-prompt" data-prompt-posto="[^"]+"></div>)?<div class="lv-scheda">`));   // nota 238: il posto della riga «Prompt», dove c'è una persona
  const tasti = h => [...h.matchAll(/data-(bottone|conferma|riordino-esito|riordino-nr|riordino-spento|scelta-esito)=/g)].map(m => m[1]);
  let h = P.vista('persona', { persona: 'coda|c1' }).html;              // coda: gli esiti della telefonata
  testata(h, 'Telefonata', 'Laura Ferri'); assert.ok(tasti(h).length >= 6 && tasti(h).every(t => t === 'bottone'));
  h = P.vista('persona', { persona: 'ds|d1' }).html;                    // Dare Seguito: gli stessi esiti
  testata(h, 'Dare Seguito', 'Gino Pace'); assert.match(h, /<div class="sotto">scaduto da 3 giorni<\/div>/); assert.ok(tasti(h).every(t => t === 'bottone'));
  h = P.vista('persona', { persona: 'conf|k1' }).html;                  // conferma: Confermato · Sposta · Annullato · Non risponde
  testata(h, 'Conferma', 'Giulia Conti'); assert.deepEqual(tasti(h), ['conferma', 'conferma', 'conferma', 'conferma']);
  h = P.vista('persona', { persona: 'rio|r1' }).html;                   // riordino: i suoi esiti
  testata(h, 'Riordino', 'Rosa Aprile'); assert.ok(tasti(h).includes('riordino-esito') && tasti(h).includes('riordino-nr'));
  h = P.vista('persona', { persona: 'scelta|s1', scelte: true }).html;  // scelta a mano: gli esiti della telefonata
  testata(h, 'Telefonata · scelta', 'Carla Bo'); assert.ok(tasti(h).length >= 6 && tasti(h).every(t => t === 'scelta-esito'));
  delete P.memo.scelte;
  // la testata interna delle card (nome ripetuto, striscia, freccia) è nascosta da una regola sola
  assert.match(P.stile, /\.lv-scheda \.riga-coda, \.lv-scheda \.strip, \.lv-scheda \.conferma > \.corpo > \.nome, \.lv-scheda \.conf-testo \{ display: none; \}/);
});

prova('Dato l\'esito la persona sparisce dalla coda: si torna all\'elenco e la riga resta, con la spunta', () => {
  const { m } = P.vista('persona', { persona: 'coda|c1' });
  assert.equal(m.LV.vista, 'persona');
  m.ST.risultato.coda = m.ST.risultato.coda.filter(x => x.id !== 'c1');   // l'esito l'ha tolta dalla coda
  m.disegnaOggi();
  assert.equal(m.LV.vista, 'oggi');
  assert.deepEqual(m.LV.fatte, [{ tipo: 'coda', id: 'c1', nome: 'Laura Ferri' }]);
  P.memo.coda = true;   // la riga dei contatti aperta
  m.disegnaOggi();
  assert.match(P.app.innerHTML, /<div class="lv-persona fatta">[\s\S]*?<b>Laura Ferri<\/b><small>fatto<\/small>/);
  delete P.memo.coda;
});

prova('Come sto andando questo mese?: una card per area, con tutte le voci e il «Dettaglio ›»; sotto gli obiettivi', () => {
  const h = P.vista('mese').html;
  assert.deepEqual([...h.matchAll(/data-lv-area="(\w+)"/g)].map(m => m[1]), ['volume', 'azione', 'squadra', 'segni', 'crescita']);
  const volume = h.slice(h.indexOf('data-lv-area="volume"'), h.indexOf('data-lv-area="azione"'));
  assert.match(volume, /Dettaglio ›/);
  assert.deepEqual([...volume.matchAll(/<div class="lv-voce"><span>([^<]*)<\/span>/g)].map(m => m[1]), ['VPG', 'VPP', 'VP Clienti']);
  assert.match(h, /Obiettivi di Ottobre/);
  assert.doesNotMatch(h, /Com'è andato settembre|id="ds-confronto"/);   // tappa 3: il confronto ha una strada sola, nelle card (qui sotto)
  assert.match(h, /e il confronto con settembre/);
});

prova('L\'area: le stesse voci con il mese scorso accanto, a parole; mai «mancato»; il collegamento ai 12 mesi nel Check', () => {
  const h = P.vista('area', { area: 'volume' }).html;
  assert.match(h, /‹ Come sto andando questo mese\?/);
  assert.match(h, /Settembre: 3100 su 3800 · <b class="lv-quasi">Quasi<\/b>/);   // 82% → Quasi
  assert.match(h, /Settembre: 480 su 500 · <b class="lv-quasi">Quasi<\/b>/);
  assert.match(h, /Vedi i 12 mesi nel Check/);
  assert.doesNotMatch(h, /mancat/i);
});

prova('Qual è il mio prossimo traguardo?: Leader 1° livello, Core, Pacesetter e i livelli; il più vicino è segnato; dalla nota 092 anche il Platino', () => {
  const h = P.vista('traguardo', { vp: 150, sponsor: 2, cep: false }).html;
  assert.deepEqual([...h.matchAll(/data-lv-grad="(\w+)"/g)].map(m => m[1]), ['leader1', 'core', 'pace', 'lc', 'elc', 'arg', 'plat']);
  assert.equal((h.match(/Il più vicino/g) || []).length, 1);
  assert.match(h.slice(h.indexOf('data-lv-grad="pace"')), /^data-lv-grad="pace"[\s\S]*?Il più vicino/);   // qui è il Pacesetter
  assert.match(h, /I livelli · ancora nessuno raggiunto/);
  assert.match(h, /Segni Vitali: 9% · 5 prime linee · 5 CEP · 15 nel gruppo/);
  assert.match(h, /<b>Platino<\/b>/);   // nota 092: prima c'era solo nel Check
  // la riga dice cosa manca, corto
  assert.match(h, /Core<\/b>[\s\S]*?Mancano: [^<]* e altre \d/);
});

prova('081 (7): in Dashboard «di cui Leaders Club» risponde come nel Check, con la stessa funzione: l\'Admin apre l\'elenco e spunta una linea', async () => {
  const scritte = [], dbqPrima = P.stub.dbq;
  P.stub.dbq = async cosa => { scritte.push(cosa); return { data: null, error: null }; };
  const { m } = P.vista('gradino', { gradino: 'elc' });
  m.ST.utente.ruolo = 'Admin'; m.disegnaOggi();
  assert.match(P.app.innerHTML, /<button class="lc-apri" data-lcapri aria-expanded="false">di cui Leaders Club ›<\/button>/);
  P.clic('[data-lcapri]');
  assert.equal(m.CK.lcAperto, true);
  assert.match(P.app.innerHTML, /data-lc="A" data-mese="202610" aria-pressed="false">Alberto Bellini</);
  await P.clic('[data-lc="A"]');
  assert.deepEqual(scritte, ['segna Leaders Club']);
  assert.deepEqual(m.CK.lcLinee.map(x => [x.partner_id, x.mese]), [['A', 202610]]);
  assert.equal(m.LV.vista, 'gradino');   // si resta sulla pagina del livello, ridisegnata con la spunta
  assert.match(P.app.innerHTML, /data-lc="A" data-mese="202610" aria-pressed="true">✓ Alberto Bellini</);
  P.stub.dbq = dbqPrima;
});

prova('Il gradino e il livello: Leaders Club senza Core; Executive con le due righe sotto «Linee riceventi Bonus»', () => {
  let h = P.vista('gradino', { gradino: 'lc' }).html;
  assert.match(h, /<h1>Leaders Club<\/h1>/);
  assert.doesNotMatch(h, /<span>Core<\/span>/);
  assert.match(h, /Dove puoi crescere verso Leaders Club/);
  assert.match(h, /data-nonora=/);
  h = P.vista('gradino', { gradino: 'elc' }).html;
  assert.match(h, /<span>Linee riceventi Bonus<\/span>[\s\S]*?<div class=" sottovoce"><span>di cui al 6%<\/span>[\s\S]*?<div class=" sottovoce"><span>di cui Leaders Club<\/span>/);
  assert.doesNotMatch(h, /<span>Core<\/span>/);
  // il Core ha il suo nome nuovo e la porta al Modulo
  h = P.vista('gradino', { gradino: 'core' }).html;
  assert.match(h, /Sviluppa 100 VP \(10 clienti\)/);
  assert.match(h, /data-vai="core"/);
  // Pacesetter e Leader 1° livello: le loro voci e il consiglio
  assert.match(P.vista('gradino', { gradino: 'leader1' }).html, /100 VPP[\s\S]*Ticket WES[\s\S]*Ticket BBS[\s\S]*Abbonamento CEP/);
});

prova('Il mio avvio è una sottopagina del nuovo: i passi aperti e il consiglio', () => {
  const h = P.vista('avvio', { nuovo: true }).html;
  assert.match(h, /‹ Oggi/);
  assert.match(h, /id="mio-avvio"/);
  assert.match(h, /data-mio-passo=/);
  assert.match(h, /Un consiglio/);
});

prova('Tutti (Partner Select): resta la Dashboard dei soli numeri, senza le tessere', () => {
  const m = P.avvia();
  P.carica(m);
  m.PS.scelto = 'tutti';
  m.LV.vista = 'home';
  m.disegnaOggi();
  assert.doesNotMatch(P.app.innerHTML, /lv-tile/);
  assert.match(P.app.innerHTML, /I contatti del giorno, le conferme e i riordini sono di ogni partner/);
});

prova('Il tab «Oggi» riporta al primo livello', () => {
  const { m } = P.vista('area', { area: 'azione' });
  m.vaiAlPrimoLivello();
  assert.deepEqual([m.LV.vista, m.LV.area], ['home', null]);
});

prova('Toccando: dal primo livello alla sottopagina, alla persona e indietro (la strada vera, con i legami della pagina)', () => {
  const { m } = P.vista('home');
  P.clic('[data-lv]', 0);   // Chi sento oggi?
  assert.equal(m.LV.vista, 'oggi');
  assert.match(P.app.innerHTML, /data-lv-persona="coda\|c1"/);
  P.clic('[data-lv-persona="coda|c1"]');
  assert.equal(m.LV.vista, 'persona');
  assert.match(P.app.innerHTML, /<h1[^>]*>Laura Ferri<\/h1>/);
  P.clic('#lv-indietro');
  assert.equal(m.LV.vista, 'oggi');
  P.clic('#lv-indietro');
  assert.equal(m.LV.vista, 'home');
  // Report e Griglia PM aprono le pagine di prima
  P.clic('#ds-altro');
  assert.deepEqual([m.ST.tab, m.vistaReport && m.vistaReport()], ['report', undefined]);
});

prova('«Annullato» su una conferma: chiede, toglie l\'appuntamento, si torna all\'elenco e la riga resta con la spunta', () => {
  const { m } = P.vista('persona', { persona: 'conf|k1' });
  const chiamate = [];
  const rpc = P.stub.supa.rpc;
  P.stub.supa.rpc = (nome, arg) => { chiamate.push([nome, arg]); return Promise.resolve({ error: null }); };
  P.stub.dbq = async (_, p) => p;   // dbq(etichetta, promessa) → la risposta della promessa
  return Promise.resolve(P.clic('[data-conferma="annulla"]')).then(() => {
    P.stub.supa.rpc = rpc;
    assert.deepEqual(chiamate.filter(c => c[0] !== 'salva_prossimo_traguardo'), [['elimina_azione', { p_azione: 'k1' }]]);
    assert.equal(m.CONF.righe.length, 0);
    assert.equal(m.LV.vista, 'oggi');   // la scheda non c'è più
    assert.deepEqual(m.LV.fatte.map(x => [x.tipo, x.nome]), [['conf', 'Giulia Conti']]);
    assert.ok(P.toast.some(t => /Giulia Conti · appuntamento annullato/.test(t)));
  });
});

prova('Il mese: la card apre l\'area, l\'area porta al Check; il traguardo apre il gradino', () => {
  const { m } = P.vista('mese');
  P.clic('[data-lv-area="azione"]');
  assert.deepEqual([m.LV.vista, m.LV.area], ['area', 'azione']);
  P.clic('#lv-12mesi');
  assert.equal(m.ST.tab, 'check');
  assert.deepEqual({ ...m.CK.da }, { etichetta: 'Azione', tab: 'oggi' });   // nota 081, punto 2: la freccia del Check dice «‹ Azione» e torna qui
  m.ST.tab = 'oggi';
  m.LV.vista = 'traguardo'; m.disegnaOggi();
  P.clic('[data-lv-grad="core"]');
  assert.deepEqual([m.LV.vista, m.LV.gradino], ['gradino', 'core']);
  P.clic('#lv-indietro');
  assert.equal(m.LV.vista, 'traguardo');
});

// ── Telefonate scelte a mano (Azioni, nota 012; decisioni di Ignazio 04/10/2026) ──
prova('Telefonate scelte a mano: in più dei contatti del giorno, con giorno e ora; il conto dice «5 di 5 ✓ e 2 in più», mai «7 di 5»', () => {
  let h = P.vista('oggi', { scelte: true, fatti: 7 }).html;
  assert.match(h, /<div class="sotto">[^<]*· fatti 7 di 16<\/div>/);   // tappa 6: un conto solo, 7 esiti di oggi e 9 righe aperte
  assert.doesNotMatch(h, /7 di 5/);
  h = P.vista('oggi', { scelte: true, apri: ['scelte'] }).html;
  assert.deepEqual([...h.matchAll(/data-lv-persona="(scelta\|[^"]+)"/g)].map(m => m[1]), ['scelta|s2', 'scelta|s1']);   // la rimasta da ieri prima
  assert.match(h, /<b>Dario Lupo<\/b><small>Telefonata · scelta · Alle 17:30 · era per ieri<\/small>/);
  assert.match(h, /<b>Carla Bo<\/b><small>Telefonata · scelta · Senza orario<\/small>/);
  assert.match(h, /data-lv-persona="coda\|c3"[\s\S]*data-lv-persona="scelta\|s2"/);   // nel gruppo «Poi si contatta», dopo la coda
  const home = P.vista('home', { scelte: true }).html;   // il primo livello le conta tra le cose di oggi
  assert.match(home, /<small>4 da chiudere · 5 da chiamare · fatti 2 di 11<\/small>/);
  assert.match(home, /<i class="lv-n">9<\/i>/);
  delete P.memo.scelte;
});

prova('La telefonata scelta a mano: la stessa scheda, gli esiti della telefonata chiudono QUELLA azione (chiudiAppuntamento, non registra_esito); senza orario l\'ora è adesso', async () => {
  const { m, html: h } = P.vista('persona', { scelte: true, persona: 'scelta|s1' });
  assert.match(h, /<span class="lv-chip">Telefonata · scelta<\/span><\/div><h1[^>]*>Carla Bo<\/h1><div class="sotto">Senza orario<\/div>/);
  assert.match(h, /<div class="luogo">Richiamarla per il libro<\/div>/);
  assert.equal((h.match(/Senza orario/g) || []).length, 1);   // tappa 7: una volta sola
  assert.match(h, /class="contatta"/);
  assert.match(h, /data-scelta-esito="PM Fissato"/);
  assert.match(h, /data-scelta-esito="No Risposta"/);
  assert.doesNotMatch(h, /data-bottone=/);   // non sono i bottoni della coda: non nasce una seconda azione
  P.chiusure.length = 0;
  await P.clic('[data-scelta-esito="Richiamare"]');
  assert.equal(P.chiusure.length, 1);
  const [e, esito, opz] = P.chiusure[0];
  assert.deepEqual([e.id, e.contatto_id, e.categoria, esito], ['s1', 'x5', 'Prospect', 'Richiamare']);
  assert.equal(e.contatti.nome, 'Carla Bo');
  assert.notEqual(e.inizio, P.iso(P.OGGI, '00:00'));   // senza orario: l'ora della telefonata è adesso, non la mezzanotte del giorno scelto
  assert.equal(typeof opz.dopo, 'function');
  // con l'ora resta la sua; il Partner ha i suoi esiti
  P.chiusure.length = 0;
  const { m: m2, html: hp } = P.vista('persona', { scelte: true, persona: 'scelta|s2' });
  assert.match(hp, /data-scelta-esito="Appuntamento"/);
  assert.doesNotMatch(hp, /data-scelta-esito="PM Fissato"/);
  await P.clic('[data-scelta-esito="Appuntamento"]');
  assert.equal(P.chiusure[0][0].inizio, P.iso('2026-10-03', '17:30'));
  // dato l'esito la riga sparisce: si torna all'elenco con la spunta
  m2.SCE.righe = m2.SCE.righe.filter(x => x.id !== 's2');
  m2.disegnaOggi();
  assert.equal(m2.LV.vista, 'oggi');
  assert.deepEqual(m2.LV.fatte, [{ tipo: 'scelta', id: 's2', nome: 'Dario Lupo' }]);
  assert.equal(m.LV.vista, 'persona');   // il primo mondo non c'entra
});

// ── Note Pagine 016 · 018 · 019 (segnalazioni di Ignazio, 06/10/2026) ──
prova('Sotto il nome si legge cosa è successo l\'ultima volta e quando (nota 016; dal 23/10 la frase della Lista, L6); «Non ora» online, anche guardando un altro partner (nota 003)', () => {
  const h = P.vista('oggi', { apri: ['coda', 'dareseguito'] }).html;
  assert.match(h, /<b>Laura Ferri<\/b><small>Telefonata · Mai contattato<\/small>/);
  assert.match(h, /<b>Marco Neri<\/b><small>Telefonata · Sentito 3 giorni fa · telefonata · Richiamare<\/small>/);
  assert.match(h, /<b>Anna Villa<\/b><small>Telefonata · Sentito ieri · appuntamento · Riconnessione<\/small>/);
  assert.deepEqual([...h.matchAll(/data-non-ora="([^"]+)"/g)].map(m => m[1]), ['c1', 'c2', 'c3']);   // non sui Dare Seguito
  assert.match(h, /<div class="lv-riga"><button class="lv-persona" data-lv-persona="coda\|c1"[\s\S]*?<\/button><button class="lv-nonora" data-non-ora="c1" title="Non ora">Non ora<\/button><\/div>/);
  // nota 003: guardando un altro partner (Partner Select, solo l'Admin) «Non ora» c'è lo stesso
  const g = P.avvia(); P.carica(g); g.PS.scelto = 'isa'; g.LV.vista = 'oggi'; g.disegnaOggi();
  assert.deepEqual([...P.app.innerHTML.matchAll(/data-non-ora="([^"]+)"/g)].map(m => m[1]), ['c1', 'c2', 'c3']);
  // offline: niente «Non ora»
  const m = P.avvia(); P.carica(m); m.ST.offline = true; m.LV.vista = 'oggi'; m.disegnaOggi();
  assert.doesNotMatch(P.app.innerHTML, /data-non-ora=/);
  assert.match(P.app.innerHTML, /Sentito 3 giorni fa · telefonata · Richiamare/);
});

prova('«Non ora» → «Salta»: la persona esce dalla coda di oggi e torna tra GIORNI_SALTA giorni (non domani), non conta come fatta; «Annulla» la rimette', async () => {
  const scritte = [], supaPrima = P.stub.supa, dbqPrima = P.stub.dbq, sceltaPrima = P.stub.sceltaDa;
  let chiesto = null;
  P.stub.supa = { rpc: () => Promise.resolve({ error: null }), from: tab => ({ update: v => ({ eq: (k, id) => { scritte.push({ tab, v, id }); return Promise.resolve({ error: null }); } }),
    // nota 162: prima di annullare si rilegge il giorno (è ancora quello messo qui)
    select: () => ({ eq: () => ({ maybeSingle: () => Promise.resolve({ data: { rientro_il: scritte.at(-1).v.rientro_il }, error: null }) }) }) }) };
  P.stub.dbq = (_, p) => p;
  P.stub.sceltaDa = async (titolo, voci) => { chiesto = { titolo, voci: voci.map(v => v.etichetta) }; return voci[0]; };
  try {
    const { m } = P.vista('oggi', { apri: ['coda'] });
    P.toast.length = 0;
    await m.nonOra('c2');
    assert.deepEqual(chiesto, { titolo: 'Non ora · Marco Neri', voci: ['Salta', 'Scegli la data'] });
    assert.equal(scritte.length, 1);
    const G = P.stub.MB21Coda.GIORNI_SALTA, salto = P.stub.MB21Coda.giornoDopo(P.OGGI, G);
    assert.equal(scritte[0].tab, 'contatti'); assert.equal(scritte[0].id, 'c2'); assert.equal(scritte[0].v.rientro_il, salto);
    assert.notEqual(salto, '2026-10-05');   // mai l'indomani
    assert.deepEqual(m.ST.risultato.coda.map(x => x.id), ['c1', 'c3']);
    assert.doesNotMatch(P.app.innerHTML, /Marco Neri/);
    assert.match(P.app.innerHTML, /· fatti 2 di 8</);   // non conta come fatta: esce dalle righe aperte
    assert.deepEqual(m.LV.fatte, []);
    assert.equal(P.toast[P.toast.length - 1], `Marco Neri · non ora, torna tra ${G} giorni (il ${salto.split('-').reverse().join('/')})`);
    await P.toast.annulla();
    assert.equal(scritte[1].v.rientro_il, P.OGGI);   // com'era prima
    assert.deepEqual(m.ST.risultato.coda.map(x => x.id), ['c1', 'c2', 'c3']);
    assert.match(P.app.innerHTML, /Marco Neri/);
  } finally { P.stub.supa = supaPrima; P.stub.dbq = dbqPrima; P.stub.sceltaDa = sceltaPrima; }
});

prova('«Da catalogare» è del partner visto (nota 019): manca o è di un altro → si rifà; già suo e di oggi → niente. Lista Nomi L5: i senza categoria dalla Lista già letta, nessuna seconda lettura', async () => {
  const supaPrima = P.stub.supa, dbqPrima = P.stub.dbq;
  let letture = 0, stati = 0;
  const righe = [{ id: 'z1', nome: 'Zeta Uno', categoria: null, user_id: 'io' }, { id: 'z2', nome: 'Zeta Due', categoria: 'Prospect', user_id: 'io' }, { id: 'o1', nome: 'Di Orsola', categoria: null, user_id: 'orsola' }];
  P.stub.supa = { rpc: () => { stati++; return Promise.resolve({ data: { contatti_al_giorno: 5, fatti_oggi: 0, catalogati_oggi: 1 }, error: null }); },
    from: () => { letture++; const q = { select: () => q, eq: () => q, is: () => q, order: () => q, range: () => Promise.resolve({ data: [], error: null }) }; return q; } };
  P.stub.dbq = (_, p) => p;
  try {
    const { m } = P.vista('oggi');
    m.LS.righe = righe;
    m.ST.catalogo = { righe: [{ id: 'altrui', nome: 'Di Orsola' }], totale: 1 }; m.ST.catalogoDi = 'orsola'; m.ST.catalogoGiorno = P.OGGI;
    await m.caricaCatalogo();
    assert.equal(stati, 1); assert.equal(letture, 0);   // solo lo stato di oggi: i nomi sono quelli della Lista
    assert.deepEqual(m.ST.catalogo.righe.map(x => x.nome), ['Zeta Uno']); assert.equal(m.ST.catalogo.totale, 1); assert.equal(m.ST.catalogoDi, 'io'); assert.equal(m.ST.stato.catalogati_oggi, 1);
    await m.caricaCatalogo();   // già suo e di oggi
    assert.equal(stati, 1);
    m.ST.catalogo = null; await m.caricaCatalogo(); assert.equal(stati, 2); assert.equal(letture, 0);   // mancava
  } finally { P.stub.supa = supaPrima; P.stub.dbq = dbqPrima; }
});

prova('Nota 001: in «Chi sento oggi?» il segnale Coach Yes accanto ai nomi con una nota, nella riga e nella scheda; mai sulle conferme', () => {
  const m = P.avvia(); P.carica(m);
  m.CY.di = 'io'; m.CY.letta = Date.now(); m.CY.ids = new Set(['c2', 'x1', 'x2']);   // x1 è la persona della conferma, x2 di un riordino
  m.LV.vista = 'oggi'; P.memo.coda = true; P.memo.conferme = true; P.memo.riordini = true; m.disegnaOggi();
  assert.doesNotMatch(P.app.innerHTML, /segno-coach/);   // nota 093 (27/10): coach spento, nessun segnale
  m.impostaCoachYes(true); m.disegnaOggi();              // riacceso: come prima
  const h = P.app.innerHTML;
  assert.match(h, /<b>Marco Neri<span class="segno-coach"[^>]*data-coach-yes="c2"/);
  assert.doesNotMatch(h, /<b>Laura Ferri<span class="segno-coach"/);
  assert.match(h, /<b>Rosa Aprile<span class="segno-coach"[^>]*data-coach-yes="x2"/);   // il riordino è una telefonata
  assert.doesNotMatch(h, /data-coach-yes="x1"/);                                          // la conferma no
  m.LV.vista = 'persona'; m.LV.persona = 'coda|c2'; m.disegnaOggi();
  assert.match(P.app.innerHTML, /<h1[^>]*>Marco Neri<span class="segno-coach"/);
  m.PS.scelto = 'tutti';                                                                    // con «Tutti» niente
  assert.equal(m.CY.ids.size, 3);
  m.impostaCoachYes(false); delete P.memo.coda; delete P.memo.conferme; delete P.memo.riordini;
});

prova('Verifica Dashboard, tappa 1 (Ignazio 22/10): riga del telefono spenta (codice resta), via ds-sv/ds-check e OBIETTIVI_PER_TUTTI, invito agli obiettivi anche all\'Admin', () => {
  const fs = require('node:fs'), path = require('node:path');
  const dash = fs.readFileSync(path.join(__dirname, '../../pagina-dashboard.js'), 'utf8'), ben = fs.readFileSync(path.join(__dirname, '../../pagina-benvenuto.js'), 'utf8');
  assert.match(ben, /\nconst RIGA_TELEFONO = false;\nfunction rigaTelefonoHtml\(\) \{ return RIGA_TELEFONO \? /);
  assert.match(ben, /if \(!RIGA_TELEFONO \|\| !document\.getElementById\('riga-telefono'\)/);
  assert.doesNotMatch(dash, /su\('ds-sv'|su\('ds-check'|OBIETTIVI_PER_TUTTI|obiettiviAperti/);
  const riq = dash.slice(dash.indexOf('async function mostraRiquadroObiettivi'), dash.indexOf('\n}\n', dash.indexOf('async function mostraRiquadroObiettivi')));
  assert.doesNotMatch(riq.split('\n').slice(0, 5).join('\n'), /eAdmin\(\)/);   // l'invito «È iniziato [mese]» anche all'Admin
  assert.doesNotMatch(dash, /LIMITI_ABBONAMENTO|limitato\(\)|ds-rinnova|scadenza_abbonamento/);   // Pagine 071 (22/10): l'abbonamento non c'è più
});

prova('Verifica Dashboard, tappa 2 (Ignazio 22/10): in cima un avviso solo, il più urgente; gli altri in «Altri avvisi (N) ›»', () => {
  const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
  const dash = fs.readFileSync(path.join(__dirname, '../../pagina-dashboard.js'), 'utf8');
  const da = dash.indexOf('function unAvvisoAllaVolta'), a = dash.indexOf('\n}\n', da) + 3;
  const ctx = {}; vm.createContext(ctx); vm.runInContext(dash.slice(da, a) + ';this.f = unAvvisoAllaVolta;', ctx);
  assert.equal(ctx.f([]), '');
  assert.equal(ctx.f(['<b>M</b>']), '<b>M</b>');   // uno solo: niente riga in più
  const h = ctx.f(['<b>M</b>', '<b>O</b>', '<b>B</b>']);
  assert.match(h, /^<b>M<\/b><details class="altri-avvisi"><summary>Altri avvisi \(2\) <em>›<\/em><\/summary><b>O<\/b><b>B<\/b><\/details>$/);
  // l'ordine: messaggi › obiettivi mancanti › biglietti da segnare › scarica la lista
  const t = dash.slice(dash.indexOf('function dashboardTesta'), da);
  const pos = ['bannerMessaggi()', 'id="ds-obiettivi"', 'riquadriBiglietto()', 'bannerScaricaLista()'].map(x => t.indexOf(x));
  assert.ok(pos.every(x => x > 0)); assert.deepEqual(pos, [...pos].sort((x, y) => x - y));
  assert.match(t, /return html \+ unAvvisoAllaVolta\(avvisi\);/);
});

prova('Verifica Dashboard, tappa 2b (Ignazio 22/10): messaggi, «Scarica la mia lista» e biglietti da segnare spenti con un interruttore (codice resta, la lettura dei biglietti non parte); «Imposta gli obiettivi» resta', () => {
  const fs = require('node:fs'), path = require('node:path');
  const dash = fs.readFileSync(path.join(__dirname, '../../pagina-dashboard.js'), 'utf8');
  assert.match(dash, /\nconst AVVISI_TEAM = \{ messaggi: false, scaricaLista: false, biglietti: false, messaggiApertura: false \};\n/);
  assert.match(dash, /AVVISI_TEAM\.messaggi && typeof bannerMessaggi === 'function' \? bannerMessaggi\(\) : ''/);
  assert.match(dash, /AVVISI_TEAM\.biglietti \? riquadriBiglietto\(\) : ''/);
  assert.match(dash, /AVVISI_TEAM\.scaricaLista && typeof bannerScaricaLista === 'function'/);
  assert.match(dash, /!AVVISI_TEAM\.biglietti \|\| vediTutti\(\) \|\| visto\(\)\.id !== ST\.utente\.id \? \{ data: \[\] \} : letta\('da_segnare'/);
  assert.match(dash, /d\.obiettiviMancanti && !senzaObiettivi \? `<button class="banner-grande obiettivi" id="ds-obiettivi">/);
  assert.match(fs.readFileSync(path.join(__dirname, '../../pagina-messaggi.js'), 'utf8'), /function bannerMessaggi/);   // il codice resta
});

prova('Verifica Dashboard, tappa 3 (Ignazio 22/10): tracce condivise e «Il mio percorso» in una riga sola «Da seguire», chiusa; un tocco la apre sulle due cose', () => {
  const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
  const dash = fs.readFileSync(path.join(__dirname, '../../pagina-dashboard.js'), 'utf8');
  const i = dash.indexOf('const DSG = '), j = dash.indexOf('\n}\n', dash.indexOf('function daSeguireHtml')) + 3;
  const ctx = { TRC: { righe: [{}, {}] }, MIO: { righe: [{ ascoltata: false }, { ascoltata: true }] }, esc: x => x,
    tracceHtml: () => '<i>TRACCE</i>', mioPercorsoHtml: () => '<i>PERCORSO</i>', rigaApribile: (id, cl, ic, t, sotto, aperta, n) => `[${id}|${t}|${sotto}|${aperta}|${n}]` };
  vm.createContext(ctx); vm.runInContext(dash.slice(i, j) + ';this.f = daSeguireHtml; this.DSG = DSG;', ctx);
  assert.equal(ctx.f(), '[dash-seguire|Da seguire|2 tracce condivise da controllare · 1 traccia da ascoltare|false|3]');   // chiusa: le due cose non si vedono
  ctx.DSG.aperto = true;
  assert.match(ctx.f(), /\|true\|3\]<div class="da-seguire"><i>TRACCE<\/i><i>PERCORSO<\/i><\/div>$/);
  ctx.tracceHtml = () => ''; ctx.mioPercorsoHtml = () => ''; assert.equal(ctx.f(), '');   // niente da seguire: niente riga
  assert.match(dash, /html \+= daSeguireHtml\(\);/); assert.doesNotMatch(dash, /atteseHtml/);   // V4 Vendite (22/10): via il riquadro «ordinano da solo»
});

prova('Verifica Dashboard, tappa 4 (Ignazio 22/10): foglio Obiettivi, sezioni una alla volta; aperta solo la prima con caselle da scrivere; scala dei bonus in una riga; salvataggio uguale a prima', () => {
  const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
  const dash = fs.readFileSync(path.join(__dirname, '../../pagina-dashboard.js'), 'utf8');
  const da = dash.indexOf('  const imposta = (b, apri) =>'), a = dash.indexOf('  sunti();', dash.indexOf('const daScrivere')) + 11;
  // finte sezioni: Volume tutta scritta, Azione con una casella vuota, Squadra vuota
  const sez = (vals) => { const corpo = { hidden: false, querySelectorAll: () => vals.map((v, i) => ({ id: 'x' + i, value: v })) };
    return { nextElementSibling: corpo, attr: {}, setAttribute(k, v) { this.attr[k] = v; }, querySelector: () => ({ textContent: '' }) }; };
  const testate = [sez(['4000', '500']), sez(['', '8']), sez(['', ''])];
  let sunti = 0;
  const ctx = { velo: { querySelectorAll: s => (s === '.ob-sez-testa' ? testate : []), addEventListener() {} }, riepilogo() {}, sunti: () => { sunti++; },
    consumoDaVpp() {}, ricordaQuota() {}, dalGruppo() {}, indicazioni() {} };
  vm.createContext(ctx); vm.runInContext(dash.slice(da, a), ctx);
  assert.deepEqual(testate.map(t => t.nextElementSibling.hidden), [true, false, true]);   // aperta solo Azione, la prima con caselle vuote
  testate[2].onclick();   // aprire Squadra chiude Azione
  assert.deepEqual(testate.map(t => t.nextElementSibling.hidden), [true, true, false]);
  testate[2].onclick();   // di nuovo: si richiude, tutte chiuse
  assert.deepEqual(testate.map(t => t.nextElementSibling.hidden), [true, true, true]);
  // il salvataggio e i campi non cambiano: il tasto «Salva obiettivi» scrive come prima (stessa tabella), i campi sono quelli di dashboard.js (16)
  const i = dash.indexOf("velo.querySelector('#ob-si').onclick");
  assert.ok(i > 0); assert.match(dash.slice(i, i + 4000), /dbq\('salva obiettivi', supa\.from\('obiettivi_mese'\)/); assert.match(dash.slice(i, i + 4000), /supa\.from\('obiettivi_linee'\)\.insert/);
  assert.equal(require('../../dashboard.js').CAMPI_OBIETTIVI.flatMap(g => g[2]).length, 16);
  assert.match(fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8'), /\.ob-livelli \{ display: flex; flex-wrap: nowrap;[^}]*overflow-x: auto;/);
});

(async () => {
  for (const [nome, fn] of coda) { await fn(); ok++; console.log('OK  ' + nome); }
  console.log(`\n${ok} prove superate`);
})().catch(e => { console.error(e); process.exit(1); });
