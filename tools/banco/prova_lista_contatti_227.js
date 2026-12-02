// Prova della nota Pagine 227 (Ignazio 02/12/2026, foto dei Giorni a 2 colonne larghe: «la dicitura corretta "Lista e contatti", pur essendoci teoricamente
// lo spazio, non si vede in maniera corretta: si vede solo "Lista"»): il nome intero «Lista e Contatti» dove entra (blocchi larghi della griglia, carte di
// Pianifica, suggerimento del trascinamento), «Lista» solo nei blocchi davvero stretti, con una regola sulla larghezza (@container). Gli altri corti (PM, LdS…)
// come prima. Provato anche nella pagina vera: Giorni 2 e 5 colonne e Settimana a 1280 px il nome intero, Settimana a 1100 e 1000 px «Lista».
// Uso: node tools/banco/prova_lista_contatti_227.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const S = require('../../spazi.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const PA = leggi('pagina-agenda.js'), IDX = leggi('index.html');
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);

prova('Il nome dove c\'è posto: «Lista e Contatti»; gli altri tipi il corto di sempre', () => {
  assert.equal(S.cortoLargo('Telefonate'), 'Lista e Contatti'); assert.equal(S.TIPI.Telefonate.corto, 'Lista');
  for (const t of ['Piano Marketing', 'Consulenza PRD', 'Team', 'LOS', 'SdS/OPEN']) assert.equal(S.cortoLargo(t), S.TIPI[t].corto, t);
});
prova('Il blocco della griglia scrive i due nomi; lo stile sceglie secondo la larghezza; senza nome largo come prima', () => {
  const ctx = { esc }; vm.createContext(ctx);
  vm.runInContext(PA.match(/^const nomeSev = .*\n/m)[0] + PA.match(/^const testoSev = [\s\S]*?\);\n/m)[0] + 'this.t = testoSev;', ctx);
  assert.equal(ctx.t('Lista', '', 40, 'Lista e Contatti'), '<span><b class="sev-nome"><span class="sev-largo">Lista e Contatti</span><span class="sev-corto">Lista</span></b></span>');
  assert.equal(ctx.t('PM', 'da riempire', 40, 'PM'), '<span><b>PM</b></span><span>da riempire</span>');
  assert.equal(ctx.t('LdS', 'Serata Alfa', 20), '<span><b>LdS</b> Serata Alfa</span>');
  assert.match(PA, /y\(b\.cima \+ b\.alta\) - y\(b\.cima\) - 2, MB21Spazi\.cortoLargo\(b\.x\.tipo\)\)\}/);
  assert.match(IDX, /\.ag-sev \{ container-type: inline-size; \}/);
  assert.match(IDX, /@container \(max-width: 84px\) \{ \.ag-sev span \.sev-largo \{ display: none; \} \.ag-sev span \.sev-corto \{ display: inline; \} \}/);
});
prova('Le carte di Pianifica e il suggerimento del trascinamento: il nome intero; la carta dello spazio va a capo invece di perdere l\'ora', () => {
  assert.equal((PA.match(/<span class="pn-t"><b>\$\{esc\(S\.cortoLargo\(x\.tipo\)\)\} · /g) || []).length, 2);
  assert.match(PA, /\$\{b\.spazio \? MB21Spazi\.cortoLargo\(b\.spazio\.tipo\) \+ ' ' : ''\}/);
  assert.match(IDX, /\.pn-card\.pn-spazio \.pn-t b \{ white-space: normal; \}/);
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
