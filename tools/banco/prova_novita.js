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
    document: { addEventListener: (tipo) => ascolti.push(tipo) } };
  vm.createContext(ctx);
  vm.runInContext(leggi('pagina-novita.js') + ';this.versione = versione;', ctx);
  assert.equal(ctx.versione(), '<div class="versione">Versione 10/12/2026 · 09:00</div>');
  assert.deepEqual(ascolti, ['visibilitychange']);   // nessun ascolto del tocco: resta solo il controllo della versione più recente
});

prova('252: nessun resto delle Novità nel codice dell\'app', () => {
  const radice = path.join(__dirname, '..', '..');
  const file = fs.readdirSync(radice).filter(f => f.endsWith('.js')).concat('index.html');
  for (const f of file) {
    const t = leggi(f);
    assert.doesNotMatch(t, /foglioNovita|controllaNovita|righeNovita|chiaveNovita|Novità dall'ultima volta|class="nv-|\.nv-riga|\.nv-pagina|\.versione\.nuova/, f);
  }
  assert.doesNotMatch(leggi('index.html'), /\.versione \{[^}]*cursor: pointer/);
});

console.log(`\n${ok} prove superate`);
