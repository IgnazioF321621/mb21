// Prova della nota Pagine 216 (Ignazio 29/11/2026): (1) «Mi annulla solo l'ultima azione, ma non mi fa andare oltre quella…» → la freccia ↶ ricorda le ultime 10
// azioni della pagina, ogni tocco ne annulla una indietro; la ↷ le rifà in ordine (un trascinamento si rifà con la stessa scrittura); cambiando pagina si
// riparte da zero. (2) La telefonata senza orario in cima al giorno: «Elimina» (eliminaAppuntamento, con conferma e ↶). Codice vero, dati finti.
// Uso: node tools/banco/prova_frecce_216.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const { Nodo } = require('../design/mini_dom.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const IDX = leggi('index.html'), PA = leggi('pagina-agenda.js');
const pezzo = (src, inizio) => { const da = src.indexOf(inizio); assert.ok(da >= 0, inizio); return src.slice(da, src.indexOf('\n}\n', da) + 3); };
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);

function mondo() {
  const app = new Nodo();
  const ctx = { ic: n => `[${n}]`, app, ST: { tab: 'agenda' }, esc: x => x, setTimeout: () => 0, clearTimeout() {},
    document: { getElementById: id => app.querySelector('#' + id), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: () => ({ remove() {}, querySelector: () => ({}) }), body: { appendChild() {} } } };
  vm.createContext(ctx);
  const da = IDX.indexOf('const FRECCE ='), a = IDX.indexOf('\n}\n', IDX.indexOf('function mostraToast(')) + 3;
  vm.runInContext(IDX.slice(da, a).replace('const FRECCE', 'var FRECCE') + ';this.F = { frecceHtml, segnaAzione, scordaFrecce, frecciaIndietro, frecciaAvanti, FRECCE, FRECCE_MAX };', ctx);
  app.innerHTML = `<h1>MB Plan</h1>${ctx.F.frecceHtml()}`;
  // un «valore» che le azioni cambiano: ogni azione lo porta da `prima` a `dopo`; annullare lo rimette, rifare lo rifà e la rimette in «indietro»
  const st = { v: 0, log: [] };
  const azione = n => { const prima = st.v; st.v = n; const rifai = async () => { st.v = n; st.log.push('rifai ' + n); ctx.F.segnaAzione('a' + n, annulla, rifai); };
    const annulla = async () => { st.v = prima; st.log.push('annulla ' + n); }; ctx.F.segnaAzione('a' + n, annulla, rifai); };
  const stato = () => [app.querySelector('#fr-indietro').disabled ? 'spenta' : 'accesa', app.querySelector('#fr-avanti').disabled ? 'spenta' : 'accesa'].join(' · ');
  return { ctx, F: ctx.F, st, azione, stato };
}

prova('Le ultime 10: dodici azioni, dieci si annullano una alla volta (dalla più recente), poi la freccia ↶ si spegne', async () => {
  const m = mondo();
  for (let i = 1; i <= 12; i++) m.azione(i);
  assert.equal(m.F.FRECCE_MAX, 10); assert.equal(m.F.FRECCE.indietro.length, 10);
  for (let i = 0; i < 10; i++) await m.F.frecciaIndietro();
  assert.equal(m.st.v, 2);   // l'azione 3 riporta al valore dopo la 2: le prime due non si annullano più
  assert.deepEqual(m.st.log.slice(0, 3), ['annulla 12', 'annulla 11', 'annulla 10']);
  assert.equal(m.stato(), 'spenta · accesa');
  await m.F.frecciaIndietro(); assert.equal(m.st.v, 2);   // niente più da annullare
});

prova('La ↷ le rifà in ordine (dalla più vecchia annullata alla più recente) e le rimette nella ↶', async () => {
  const m = mondo();
  m.azione(1); m.azione(2); m.azione(3);
  await m.F.frecciaIndietro(); await m.F.frecciaIndietro(); await m.F.frecciaIndietro();
  assert.equal(m.st.v, 0); assert.equal(m.stato(), 'spenta · accesa');
  await m.F.frecciaAvanti(); assert.equal(m.st.v, 1);
  await m.F.frecciaAvanti(); assert.equal(m.st.v, 2);
  assert.equal(m.stato(), 'accesa · accesa');
  await m.F.frecciaIndietro(); assert.equal(m.st.v, 1);   // e si torna indietro di nuovo
  await m.F.frecciaAvanti(); await m.F.frecciaAvanti(); assert.equal(m.st.v, 3);
  assert.equal(m.stato(), 'accesa · spenta');
});

prova('Un\'azione nuova svuota la ↷; un annullamento che non riesce resta nella ↶; un\'azione senza «rifai» annullata ferma la ↷', async () => {
  const m = mondo();
  m.azione(1); m.azione(2); await m.F.frecciaIndietro(); m.azione(5);
  assert.equal(m.stato(), 'accesa · spenta');
  const n = mondo();
  n.F.segnaAzione('x', async () => false, async () => {});
  await n.F.frecciaIndietro(); assert.equal(n.F.FRECCE.indietro.length, 1);
  const k = mondo();
  k.azione(1); await k.F.frecciaIndietro(); k.F.FRECCE.rifacendo = true; k.F.segnaAzione('senza', async () => {}); k.F.FRECCE.rifacendo = false;
  assert.equal(k.F.FRECCE.avanti.length, 1);   // rifacendo, la ↷ resta
  await k.F.frecciaIndietro(); assert.equal(k.stato(), 'spenta · spenta');
  assert.equal(k.F.FRECCE.avanti.length, 0);
});

prova('Cambiando pagina si riparte da zero', () => {
  const m = mondo();
  m.azione(1); m.azione(2);
  m.ctx.ST.tab = 'lista'; m.F.frecceHtml();
  assert.equal(m.F.FRECCE.indietro.length, 0); assert.equal(m.F.FRECCE.avanti.length, 0);
});

prova('I trascinamenti si rifanno con la stessa scrittura: spostamento, blocco telefonate, spazio (Giorno, Giorni, Settimana), durata dal bordo', () => {
  assert.equal((IDX.match(/\}, \(\) => eseguiSposta\(e, g, o, durata, dopo, testo\)\);/g) || []).length, 2);
  assert.match(PA, /function azioneDaRifare\(testo, annulla, scrivi, ridisegna\) \{\n  const rifai = async \(\) => \{ if \(\(await scrivi\(\)\) === false\) return; mostraToast\(testo, annulla, rifai\); await ridisegna\(\); \};\n  return mostraToast\(testo, annulla, rifai\);\n\}/);
  for (const f of ['async function finePosaSpazio', 'async function fineBordo', 'async function finePosaTelefonate', 'async function fineBlocco']) assert.match(pezzo(PA, f), /azioneDaRifare\(/, f);
});

prova('La telefonata senza orario: nel suo foglio «Elimina questa telefonata», con la funzione di tutti gli appuntamenti', () => {
  const fa = IDX.slice(IDX.indexOf('async function foglioAzione'), IDX.indexOf('async function foglioAzione') + 20000);
  assert.match(fa, /\$\{senzaOra \? `<button type="button" class="link elimina-qui" id="fa-elimina">\$\{ic\('elimina'\)\} Elimina \$\{esc\(A\.contattoDiModo\(a\.modalita\)\.questo\)\}<\/button>` : ''\}/);   // nota 225: «questa telefonata», «questo messaggio»…
  assert.match(fa, /if \(\$\('fa-elimina'\)\) \$\('fa-elimina'\)\.onclick = \(\) => \{ chiudi\(\); eliminaAppuntamento\(\{ \.\.\.a \}, opz\.dopo \|\| /);
  assert.match(PA, /\.ag-so-giorno \.ag-so\[data-so\]'\)\.forEach\(b => \{ b\.onclick = \(\) => foglioAzione\(b\.dataset\.so, \{ ritorno: null, dopo: \(\) => apriAgenda\(\) \}\); \}\);/);
  assert.match(IDX, /\}, \(\) => eliminaAppuntamento\(e, dopo\)\);/);   // «Elimina» ha già la ↶ e la ↷
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
