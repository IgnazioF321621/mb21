// Prova della nota Pagine 222 (Ignazio 29/11/2026: «le sessioni di telefonate devono diventare Lista e Contatti»): cambia solo il nome che si legge dello spazio
// di tipo 'Telefonate', ovunque lo prende da MB21Spazi.TIPI (Programmare la settimana, griglie, Pianifica, foglio dello spazio) e nel calendario (formato.ts);
// nella griglia stretta «Lista». Il tipo nel database resta 'Telefonate'; le telefonate vere (azioni «Contatto») non cambiano. Uso: node tools/banco/prova_lista_contatti_222.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const S = require('../../spazi.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);

prova('Il nome che si legge: «Lista e Contatti», corto «Lista»; il tipo resta «Telefonate»', () => {
  const t = S.TIPI.Telefonate;
  assert.equal(t.nome, 'Lista e Contatti'); assert.equal(t.corto, 'Lista'); assert.equal(t.plurale, 'Lista e Contatti');
  assert.equal(t.uno, 'la Lista e Contatti'); assert.equal(t.tanti, 'Lista e Contatti'); assert.equal(t.piccolo, 'Lista e Contatti');
  assert.equal(S.titolo({ tipo: 'Telefonate', nome: null }), 'Lista e Contatti');
  assert.ok(S.DA_PREPARARE.includes('Telefonate'));   // la chiave di sempre
  assert.deepEqual(S.PERSONE_DOPO.Telefonate, { tipo: 'Appuntamento', modalita: 'Lista/Contatti' });   // con le persone: come prima
});

prova('Nel calendario «[MB] Lista e Contatti» (il formato della funzione online: va ripubblicata)', () => {
  assert.match(leggi('supabase/functions/calendario/formato.ts'), /'Telefonate': 'Lista e Contatti' \};/);
});

prova('Niente «Sessione di telefonate» rimasto in quello che si legge', () => {
  for (const f of ['spazi.js', 'pagina-agenda.js', 'pagina-oggi.js', 'index.html', 'supabase/functions/calendario/formato.ts'])
    assert.doesNotMatch(leggi(f).split('\n').filter(r => !/^\s*\/\//.test(r) && !/\/\/.*essione di telefonate/.test(r)).join('\n'), /['"`>]Sessioni? di telefonate/, f);
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
