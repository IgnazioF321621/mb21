// Prova di «Famiglia a scelte» (Ignazio 20/12/2026): nella sezione Dati della scheda la Famiglia non si scrive più ogni volta, si sceglie dall'elenco a
// scendere (Sposato/a · Convivente · Fidanzato/a · Single, secondo il Sesso), con Figli (dal 30/12/2026 una voce sola col numero, 0 = nessuno); la riga scritta di prima resta come «Note sulla famiglia».
// Codice vero (pagina-lista.js, lista.js, index.html) a pezzi, finto DOM (tools/design/mini_dom.js), dati finti. Uso: node tools/banco/prova_famiglia_figli.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js'), E = require('../../esporta.js');
const { Nodo } = require('../design/mini_dom.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const PL = leggi('pagina-lista.js'), IDX = leggi('index.html');
const pezzo = (src, inizio) => { const da = src.indexOf(inizio); assert.ok(da >= 0, inizio); return src.slice(da, src.indexOf('\n}\n', da) + 3); };
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const uguale = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));
let ok = 0;
const coda = [];
const prova = (nome, fn) => coda.push([nome, fn]);

// la sezione Dati vera in un finto mondo (come prova_scheda_253.js), con un database che registra le scritture
function datiVeri(c, quello, sesso) {
  const app = new Nodo(), scritte = [], avvisi = [];
  app.innerHTML = '<div id="sezione"></div>';
  const adesso = () => Object.assign({}, c, { quello_che_so: quello }, ...scritte.filter(x => x.op === 'update').map(x => x.v));
  const from = t => { const x = { t, op: null, v: null }; const q = new Proxy({}, { get: (_, p) => (p === 'then' ? (ok2 => Promise.resolve(ok2({ data: x.op === 'select' ? adesso() : null, error: null })))
    : (...a) => { if (['update', 'insert', 'delete'].includes(p)) { x.op = p; x.v = a[0]; scritte.push(x); } if (p === 'select' && !x.op) x.op = 'select'; return q; }) }); return q; };
  const LSf = { righe: [{ ...c }], datiExtra: { id: c.id, compleanno: null, sesso, lavoro: null, codice_amway: null, quello_che_so: quello }, account: { id: c.id, dal: null }, sezione: 'dati', promptDati: { id: c.id, dati: {} } };
  LSf.contatto = LSf.righe[0];
  const ctx = { esc, ic: n => `[${n}]`, MB21Lista: L, MB21Rubrica: require('../../rubrica.js'), MB21Coda: { oggiRoma: () => '2026-12-20' }, MB21Agenda: require('../../agenda.js'), LS: LSf,
    soloGuardo: () => false, classeCat: k => 'cat-' + k, dbq: (n, p) => Promise.resolve(p), leggiComuni: async () => [], comuniPronti: null, testoDoppioni: () => '',
    supa: { from, rpc: () => Promise.resolve({ error: null }) },
    aggiornaRiga: async () => {}, chiediConferma: async () => true, mostraToast: (t, annulla) => avvisi.push({ t, annulla }),
    disegnaScheda() {}, mostraAccountCliente() {}, accountDi: async () => null, elimina() {}, ripristina() {}, domandaInvito() {}, azionePiu() {}, copiaCodice() {}, allungaNota() {},
    setTimeout: f => f(), document: { getElementById: id => app.getElementById(id), querySelector: x => app.querySelector(x), activeElement: null } };
  vm.createContext(ctx);
  vm.runInContext('let SCRIVO_SO = Promise.resolve();' + pezzo(PL, 'function scriviQuelloCheSo') + pezzo(PL, 'async function salvaQuelloCheSo') + ['function disegnaDati', 'function collegaDati', 'async function salvaDato', 'async function dopoDato', 'async function salvaContatto', 'function tendinaCategoriaHtml']
    .map(x => pezzo(PL, x)).join('\n') + pezzo(IDX, 'function tendina5Html') + ';this.d = disegnaDati;', ctx);
  ctx.d(LSf.contatto, LSf.datiExtra);
  const scritto = () => scritte.filter(x => x.op === 'update').map(x => x.v.quello_che_so);
  return { app, ctx, LS: LSf, scritto, avvisi, $: x => app.querySelector(x) };
}
const vociDi = (D, k) => { D.app.clic(`[data-dt-apri="${k}"]`); const inp = D.$(`[data-dt-scrivi="${k}"]`); inp.value = ''; inp.oninput();
  return D.app.querySelectorAll(`[data-dt-sugg="${k}"] [data-dt-voce]`); };
async function scelgo(D, k, nome) {
  const voci = vociDi(D, k), i = voci.findIndex(v => v.innerHTML.includes(`<span>${nome}</span>`));
  assert.ok(i >= 0, `${k}: «${nome}» tra ${voci.map(v => v.innerHTML).join(' | ')}`);
  await voci[i].onclick();
}
const nomiVoci = (D, k) => vociDi(D, k).map(v => v.innerHTML.match(/<span>(.*?)<\/span>/)[1]);
const P = { id: 'c1', user_id: 'io', nome: 'Persona Finta', categoria: 'Prospect', telefono: '+393330000001' };

prova('Le voci: Sposato/a e Fidanzato/a seguono il Sesso; Convivente e Single restano uguali', () => {
  uguale(L.vociStatoFamiglia('F').map(x => x[1]), ['Convivente', 'Fidanzata', 'Separata', 'Single', 'Sposata', 'Vedova']);
  uguale(L.vociStatoFamiglia('M').map(x => x[1]), ['Convivente', 'Fidanzato', 'Separato', 'Single', 'Sposato', 'Vedovo']);
  uguale(L.vociStatoFamiglia(null).map(x => x[1]), ['Convivente', 'Fidanzato/a', 'Separato/a', 'Single', 'Sposato/a', 'Vedovo/a']);
  uguale(L.NUMERO_FIGLI.map(x => x[1]), ['0', '1', '2', '3', '4', '5 o più']);
});

prova('Nella scheda: Famiglia e Figli sono elenchi a scendere (▾), niente pastiglie in fila; Figli è una voce sola, senza «Quanti»; la riga scritta diventa «Note sulla famiglia»', () => {
  const D = datiVeri(P, null, 'F'), h = D.app.innerHTML;
  // il blocco Famiglia dopo Professione e Tipo di lavoro, tra due linee, col titolo (Ignazio 20/12/2026)
  const ordine = ['data-dt="professione"', 'data-dt-apri="lavoro"', 'class="dt-sep"', 'data-dt-apri="fam_stato"', 'data-dt-apri="figli"', 'data-dt="so_famiglia"', 'class="dt-sep"', 'data-dt="so_interessi"'];
  let da = 0; const pos = ordine.map(x => (da = h.indexOf(x, da + 1)));
  assert.ok(pos.every(p => p > 0), JSON.stringify(pos));
  assert.match(h, /<small>Relazione<\/small><button type="button" class="dt-val dt-vuota" data-dt-apri="fam_stato" tabindex="0">aggiungi <em>▾<\/em>/);
  assert.match(h, /<small>Connessione<\/small>/);   // la Relazione di prima (il legame con me) si chiama Connessione
  assert.match(h, /<div class="dt-campo" id="dt-figli"><small>Figli<\/small>/); assert.match(h, /<small>Note sulla famiglia<\/small>/);
  assert.doesNotMatch(h, /figli_quanti|<small>Quanti|dt-pil/);
  uguale(nomiVoci(D, 'figli'), ['0', '1', '2', '3', '4', '5 o più']);
  uguale(nomiVoci(D, 'fam_stato'), ['Convivente', 'Fidanzata', 'Separata', 'Single', 'Sposata', 'Vedova']);
  uguale(nomiVoci(datiVeri(P, null, 'M'), 'fam_stato'), ['Convivente', 'Fidanzato', 'Separato', 'Single', 'Sposato', 'Vedovo']);
  uguale(nomiVoci(datiVeri(P, null, null), 'fam_stato'), ['Convivente', 'Fidanzato/a', 'Separato/a', 'Single', 'Sposato/a', 'Vedovo/a']);
});

prova('Un tocco e si salva in `quello_che_so`: Famiglia e Figli col numero; con 0 «nessuno» il numero di prima si toglie; la voce scelta toccata di nuovo si toglie', async () => {
  const D = datiVeri(P, { so: { famiglia: 'nota di prima' } }, 'F');
  await scelgo(D, 'fam_stato', 'Sposata');
  uguale(D.scritto().at(-1), { famiglia_stato: 'sposato', so: { famiglia: 'nota di prima' } });
  assert.match(D.app.innerHTML, /data-dt-apri="fam_stato" tabindex="0">Sposata <em>▾<\/em>/);
  assert.equal(D.avvisi.at(-1).t, 'Salvato');
  await scelgo(D, 'figli', '2');   // un tocco solo
  uguale(D.scritto().at(-1), { famiglia_stato: 'sposato', figli: 'si', figli_quanti: '2', so: { famiglia: 'nota di prima' } });
  assert.match(D.app.innerHTML, /data-dt="so_famiglia" value="nota di prima"/);   // la nota di prima resta lì
  assert.match(D.app.innerHTML, /data-dt-apri="figli" tabindex="0">2 <em>/);
  await scelgo(D, 'figli', '0');
  uguale(D.scritto().at(-1), { famiglia_stato: 'sposato', figli: 'no', so: { famiglia: 'nota di prima' } });
  assert.match(D.app.innerHTML, /data-dt-apri="figli" tabindex="0">0 <em>/);
  await scelgo(D, 'fam_stato', 'Sposata');   // toccata di nuovo la voce scelta: si toglie (21/12/2026, niente più «Togli»)
  uguale(D.scritto().at(-1), { figli: 'no', so: { famiglia: 'nota di prima' } });
});

prova('Figli: il 2 scelto e toccato di nuovo si toglie; una scheda di prima con «Sì» senza numero si legge «Sì» e prende il numero; «Annulla» rimette com\'era', async () => {
  const D = datiVeri(P, { figli: 'si', figli_quanti: '2' }, null);
  await scelgo(D, 'figli', '2');
  uguale(D.scritto().at(-1), null);
  await D.avvisi.at(-1).annulla();
  uguale(D.scritto().at(-1), { figli: 'si', figli_quanti: '2' });
  const S = datiVeri(P, { figli: 'si' }, null);
  assert.match(S.app.innerHTML, /data-dt-apri="figli" tabindex="0">Sì <em>/);
  uguale(nomiVoci(S, 'figli'), ['0', '1', '2', '3', '4', '5 o più']);
  await scelgo(S, 'figli', '5 o più');
  uguale(S.scritto().at(-1), { figli: 'si', figli_quanti: '5+' });
  await S.avvisi.at(-1).annulla();
  uguale(S.scritto().at(-1), { figli: 'si' });
});

prova('Figli da tastiera: «no» e «nessuno» trovano lo 0; aperto e Invio subito, chi ha «2» o il vecchio «Sì» resta com\'era', async () => {
  for (const t of ['no', 'Nessuno', '0']) uguale(L.figliCercati(t).map(x => x[0]), ['0']);
  uguale(L.figliCercati('5').map(x => x[0]), ['5+']); uguale(L.figliCercati('').length, 6); uguale(L.figliCercati('z'), []);
  for (const v of [{ figli: 'si', figli_quanti: '2' }, { figli: 'si' }]) {
    const D = datiVeri(P, v, null);
    D.app.clic('[data-dt-apri="figli"]');
    await D.$('[data-dt-scrivi="figli"]').onkeydown({ key: 'Enter' });
    uguale(D.scritto(), []);
  }
});

prova('Cambiando il Sesso la scelta già fatta si legge col genere giusto (il dato salvato è lo stesso)', () => {
  assert.match(datiVeri(P, { famiglia_stato: 'fidanzato' }, 'F').app.innerHTML, />Fidanzata <em>▾/);
  assert.match(datiVeri(P, { famiglia_stato: 'fidanzato' }, 'M').app.innerHTML, />Fidanzato <em>▾/);
  assert.match(datiVeri(P, { famiglia_stato: 'fidanzato' }, null).app.innerHTML, />Fidanzato\/a <em>▾/);
});

prova('Il valore del database si pulisce: voci sconosciute fuori; Quanti vale solo con Figli «Sì»', () => {
  const q = L.quelloCheSo({ famiglia_stato: 'boh', figli: 'no', figli_quanti: '3' });
  uguale([q.famiglia_stato, q.figli, q.figli_quanti], [null, 'no', null]);
  const q2 = L.quelloCheSo({ famiglia_stato: 'single', figli: 'si', figli_quanti: 7 });
  uguale([q2.famiglia_stato, q2.figli, q2.figli_quanti], ['single', 'si', null]);
  assert.equal(L.cambiaQuelloCheSo({ figli: 'si' }, { figli: null }), null);   // tutto vuoto: il campo torna com'era
});

prova('{{note_persona}} e «Scarica la mia lista»: la famiglia a parole in una riga, al posto della riga scritta di prima', () => {
  const c = { sesso: 'F', quello_che_so: { famiglia_stato: 'sposato', figli: 'si', figli_quanti: '2', so: { famiglia: 'il più grande va al liceo' } } };
  const t = L.testoQuelloCheSo(c, '');
  assert.match(t, /\n- Famiglia: sposata, 2 figli, il più grande va al liceo\n/);
  assert.doesNotMatch(t, /persone care della sua famiglia/);   // la famiglia non è più tra le cose da scoprire
  assert.equal(L.famigliaScritta(L.quelloCheSo({ famiglia_stato: 'single', figli: 'no' }), 'M'), 'single, senza figli');
  assert.equal(L.famigliaScritta(L.quelloCheSo({ famiglia_stato: 'vedovo', figli: 'si', figli_quanti: '3' }), 'F'), 'vedova, 3 figli');
  assert.equal(L.famigliaScritta(L.quelloCheSo({ famiglia_stato: 'separato' }), null), 'separato/a');
  assert.equal(L.quelloCheSo({ famiglia_stato: 'divorziato' }).famiglia_stato, null);   // tolta il 20/12: si ignora
  assert.equal(L.famigliaScritta(L.quelloCheSo({ figli: 'si', figli_quanti: '1' }), null), '1 figlio');
  assert.equal(L.famigliaScritta(L.quelloCheSo({ figli: 'si', figli_quanti: '5+' }), null), '5 o più figli');
  assert.equal(L.famigliaScritta(L.quelloCheSo({ famiglia_stato: 'convivente', figli: 'si' }), 'F'), 'convivente, con figli');
  assert.equal(L.quelloCheSoScritto(c.quello_che_so, 'F'), 'Famiglia: sposata, 2 figli, il più grande va al liceo');
  // le schede di prima, con solo la riga scritta: identiche a prima
  assert.match(L.testoQuelloCheSo({ quello_che_so: { so: { famiglia: 'due figli' } } }, ''), /\n- Famiglia: due figli\n/);
  assert.equal(L.quelloCheSoScritto({ relazione: 'amico', so: { famiglia: 'due figli', orari: 'sera' } }), 'Connessione: Amico/a · Famiglia: due figli · Orari: sera');
  const f = E.fogliMiaLista({ contatti: [{ id: 'c1', nome: 'Persona Finta', sesso: 'M', quello_che_so: { famiglia_stato: 'fidanzato' } }], azioni: [], note: [] });
  assert.match(JSON.stringify(f), /Famiglia: fidanzato/);
});

(async () => {
  for (const [nome, fn] of coda) { try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); } }
  console.log(`\n${ok} prove superate`);
})();
