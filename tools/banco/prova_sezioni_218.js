// Nota Pagine 218 (modello Woday): i Compiti in colonne (MB21Agenda.colonneCompiti).
// Uso: node tools/banco/prova_sezioni_218.js
const assert = require('node:assert/strict');
const A = require('../../agenda.js');

let ok = 0;
function prova(nome, fn) { fn(); ok++; console.log('OK  ' + nome); }
const c = (id, giorno, x = {}) => ({ id, giorno, scala: 'giorno', fatto_il: null, testo: id, creato_il: '2026-11-01T10:00:00Z', ...x });

prova('Mercoledì 25/11: oggi (anche i non fatti dei giorni prima), settimana (giorni fino a domenica + la Settimana), mese (dopo, fino a fine mese + il Mese)', () => {
  const oggi = '2026-11-25';
  const k = A.colonneCompiti([
    c('vecchio', '2026-11-20'), c('oggi', oggi), c('ven', '2026-11-27'), c('dom', '2026-11-29'), c('lun', '2026-11-30'),
    c('sett', '2026-11-23', { scala: 'settimana' }), c('mese', '2026-11-01', { scala: 'mese' }), c('dicembre', '2026-12-02'),
    c('fatto', oggi, { fatto_il: '2026-11-25T08:00:00Z' }), c('modello', oggi, { modello_id: 'm' }), c('core', oggi, { core: 'x' }),
  ], oggi);
  assert.deepEqual(k.oggi.map(x => x.id).sort(), ['oggi', 'vecchio']);
  assert.deepEqual(k.settimana.map(x => x.id), ['ven', 'dom', 'sett']);
  assert.deepEqual(k.mese.map(x => x.id), ['lun', 'mese']);
  assert.deepEqual(k.fatti.map(x => x.id), ['fatto']);
  assert.equal(k.lun, '2026-11-23'); assert.equal(k.mese0, '2026-11-01');
});

prova('Domenica: «Questa settimana» ha solo i compiti della Settimana; una settimana a cavallo di due mesi resta tutta nella colonna della settimana', () => {
  let k = A.colonneCompiti([c('lun', '2026-11-30'), c('sett', '2026-11-23', { scala: 'settimana' })], '2026-11-29');
  assert.deepEqual(k.settimana.map(x => x.id), ['sett']);
  assert.deepEqual(k.mese.map(x => x.id), ['lun']);   // il 30/11 è dopo questa settimana ma è ancora novembre
  k = A.colonneCompiti([c('lun', '2026-11-30'), c('gio', '2026-12-03')], '2026-12-01');
  assert.deepEqual(k.settimana.map(x => x.id), ['gio']);
  assert.equal(k.mese0, '2026-12-01');
});

prova('Un compito della Settimana o del Mese non fatto e di prima si vede in questa settimana e in questo mese', () => {
  const k = A.colonneCompiti([c('s', '2026-11-16', { scala: 'settimana' }), c('m', '2026-10-01', { scala: 'mese' })], '2026-11-25');
  assert.deepEqual(k.settimana.map(x => x.id), ['s']);
  assert.deepEqual(k.mese.map(x => x.id), ['m']);
});

console.log(`\n${ok} prove superate`);
