// Prova della nota Pagine 224 (Ignazio 29/11/2026, Mac, Settimana in Timeline con la colonna Pianifica su «3 · Compiti»: «visto che i compiti sono di lato a dx
// in calendario, li dobbiamo togliere da sotto in basso»): con la colonna «Pianifica» a lato (pianificaInColonna) sotto la griglia della Settimana niente
// elenco «Compiti» né riga del mese; senza la colonna (iPhone, iPad verticale, Settimana in Elenco) tutto com'è. I Giorni non hanno l'elenco sotto.
// Provato anche nella pagina vera a 1280 px (Timeline ed Elenco) e a 900 px. Uso: node tools/banco/prova_compiti_a_lato_224.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const PA = fs.readFileSync(path.join(__dirname, '../../pagina-agenda.js'), 'utf8');
const pezzo = (src, inizio) => { const da = src.indexOf(inizio); assert.ok(da >= 0, inizio); return src.slice(da, src.indexOf('\n}\n', da) + 3); };
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);

prova('Settimana: l\'elenco «Compiti» e la riga del mese solo senza la colonna «Pianifica» a lato', () => {
  const s = pezzo(PA, 'function disegnaSettimana');
  assert.match(s, /const colonnaSett = senzaLinguette\(\) && modoProgramma\(\) === 'timeline' && pianificaInColonna\(7\);/);
  assert.match(s, /\$\{colonnaSett \? '' : `<div class="ag-foglio">\$\{scalaSopraHtml\('mese', oggi\)\}\$\{elencoDaFareHtml\(/);
});
prova('Giorni: sotto la griglia nessun elenco dei Compiti (c\'è solo la griglia con la colonna o il tasto «Pianifica»)', () => {
  const g = pezzo(PA, 'function disegnaGiorni');
  assert.doesNotMatch(g, /elencoDaFareHtml|scalaSopraHtml/);
});
prova('La colonna «Pianifica» c\'è da 1000 px (e da 700 con 2 giorni), mai con «Tutti»: la stessa regola decide anche l\'elenco sotto', () => {
  assert.match(pezzo(PA, 'function pianificaInColonna'), /return window\.matchMedia\('\(min-width: 1000px\)'\)\.matches \|\| \(n <= 2 && window\.matchMedia\('\(min-width: 700px\)'\)\.matches\);/);
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
