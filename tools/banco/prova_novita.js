// Prova dei calcoli sulla versione (novita.js, cantiere 28) e della nota Pagine 252 (Ignazio 08/12/2026): le «Novità» non ci sono più,
// in fondo a ogni pagina resta solo «Versione …», non toccabile. Uso: node tools/banco/prova_novita.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const N = require('../../novita.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');

let ok = 0;
function prova(nome, fn) { fn(); ok++; console.log('OK  ' + nome); }

prova('chiave: come APP_VERSION, si confronta come testo', () => {
  assert.equal(N.chiave('2026.09.18 · 15:03'), '202609181503');
});

prova('data leggibile', () => {
  assert.equal(N.quandoLeggibile('2026.09.18 · 15:03'), '18/09/2026 · 15:03');
});

prova('versione più recente: letta dalla pagina pubblicata e confrontata', () => {
  assert.equal(N.versioneDa("<script>\nconst APP_VERSION = '2026.09.18 · 15:50';\n"), '2026.09.18 · 15:50');
  assert.equal(N.versioneDa('pagina senza versione'), '');
  assert.equal(N.piuRecente('2026.09.19 · 08:00', '2026.09.18 · 15:50'), true);
  assert.equal(N.piuRecente('2026.09.18 · 15:50', '2026.09.18 · 15:50'), false);
  assert.equal(N.piuRecente('2026.09.17 · 10:00', '2026.09.18 · 15:50'), false);   // copia offline più vecchia: niente avviso
  assert.equal(N.piuRecente('', '2026.09.18 · 15:50'), false);   // offline
});

prova('252: in fondo solo «Versione …», senza «Novità», non toccabile', () => {
  const ascolti = [];
  const ctx = { MB21Novita: N, APP_VERSION: '2026.12.10 · 09:00', ic: n => `[${n}]`, esc: s => String(s),
    window: { addEventListener: () => {} }, setInterval: () => {},
    document: { addEventListener: (tipo) => ascolti.push(tipo) } };
  vm.createContext(ctx);
  vm.runInContext(leggi('pagina-novita.js') + ';this.versione = versione;', ctx);
  assert.equal(ctx.versione(), '<div class="versione">Versione 10/12/2026 · 09:00</div>');
  assert.deepEqual(ascolti, ['visibilitychange']);   // nessun ascolto del tocco: resta solo il controllo della versione più recente
});

// Ignazio 25/12/2026: sul Mac la finestra resta in vista e l'avviso «C'è una versione più recente» non compariva mai
async function provaMac() {
  const banco = () => {
    const b = { ora: 1e12, doc: {}, win: {}, giro: null, letture: 0, fogli: 0, pubblicata: '2026.12.25 · 18:39', campo: false, velo: false };
    const ctx = { MB21Novita: N, APP_VERSION: '2026.12.25 · 14:39', ic: () => '', esc: String, ST: { utente: { id: 1 } }, location: { pathname: '/' },
      Date: { now: () => b.ora }, setInterval: (f, ms) => { b.giro = f; b.ms = ms; }, window: { addEventListener: (t, f) => { b.win[t] = f; } },
      fetch: async () => { b.letture++; return { ok: true, text: async () => `const APP_VERSION = '${b.pubblicata}'` }; },
      document: { visibilityState: 'visible', addEventListener: (t, f) => { b.doc[t] = f; }, getElementById: () => null,
        querySelector: () => (b.velo ? {} : null), get activeElement() { return { matches: () => b.campo !== false, value: b.campo }; },
        body: { appendChild: () => { b.fogli++; } }, createElement: () => ({ querySelector: () => ({}) }) } };
    b.ctx = ctx; vm.createContext(ctx); vm.runInContext(leggi('pagina-novita.js'), ctx);
    b.passa = async (min, f) => { b.ora += min * 60000; f(); await new Promise(r => setImmediate(r)); };
    return b;
  };
  let b = banco();
  await b.passa(0, b.giro); assert.equal(b.fogli, 1);   // finestra sempre in vista: esce da sola
  b = banco(); await b.passa(0, b.win.focus); assert.equal(b.fogli, 1);   // clic sulla finestra
  b = banco(); await b.passa(0, b.doc.visibilitychange); assert.equal(b.fogli, 1);   // iPhone, come prima
  b = banco(); b.pubblicata = '2026.12.25 · 14:39';
  await b.passa(0, b.giro); await b.passa(1, b.giro); await b.passa(1, b.win.focus); assert.equal(b.letture, 1);   // al massimo ogni 5 minuti
  b.pubblicata = '2026.12.25 · 18:39'; await b.passa(3, b.giro); assert.equal(b.fogli, 1);   // uscita dopo: entro 5 minuti si vede
  b = banco(); b.campo = 'Ciao'; await b.passa(0, b.giro); assert.equal(b.letture + b.fogli, 0);   // sta scrivendo: aspetta
  b.campo = false; b.velo = true; await b.passa(1, b.giro); assert.equal(b.fogli, 0);   // foglio aperto: aspetta
  b.velo = false; await b.passa(1, b.giro); assert.equal(b.fogli, 1);
  b = banco(); b.campo = ''; await b.passa(0, b.giro); assert.equal(b.fogli, 1);   // cursore in un campo vuoto (l'Agenda lo rimette da sola): esce
  b = banco(); b.ctx.document.visibilityState = 'hidden'; await b.passa(0, b.giro); assert.equal(b.letture, 0);   // nascosta: niente traffico
  ok++; console.log('OK  Mac: l\'avviso della versione nuova esce anche con la finestra sempre in vista');
}

prova('252: nessun resto delle Novità nel codice dell\'app', () => {
  const radice = path.join(__dirname, '..', '..');
  const file = fs.readdirSync(radice).filter(f => f.endsWith('.js')).concat('index.html');
  for (const f of file) {
    const t = leggi(f);
    assert.doesNotMatch(t, /foglioNovita|controllaNovita|righeNovita|chiaveNovita|Novità dall'ultima volta|class="nv-|\.nv-riga|\.nv-pagina|\.versione\.nuova/, f);
  }
  assert.doesNotMatch(leggi('index.html'), /\.versione \{[^}]*cursor: pointer/);
});

provaMac().then(() => console.log(`\n${ok} prove superate`)).catch(e => { console.error(e); process.exit(1); });
