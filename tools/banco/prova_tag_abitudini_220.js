// Nota Pagine 220: i tag (MB21Agenda.tagDi, riepilogoTag, conTag) e le abitudini (ripeti 'giorno', MB21Agenda.abitudini con la serie 🔥).
// Uso: node tools/banco/prova_tag_abitudini_220.js
const assert = require('node:assert/strict');
const fs = require('fs');
const A = require('../../agenda.js');

let ok = 0;
function prova(nome, fn) { fn(); ok++; console.log('OK  ' + nome); }

prova('tagDi: le #parole, in minuscolo e una volta sola; non gli indirizzi web, «pagina#2», «#1», «#a» né «&#39;»', () => {
  assert.deepEqual(A.tagDi('Chiamare Luca #squadra e #Squadra, poi #lettura. pagina#2 https://x.it/#ancora #1 #a #città_bella &#39;x'), ['squadra', 'lettura', 'città_bella']);
  assert.deepEqual(A.tagDi(null), []);
  assert.deepEqual(A.tagDi('#serata-team!'), ['serata-team']);
});

prova('riepilogoTag conta compiti e note degli appuntamenti, i più usati prima; conTag filtra', () => {
  const cose = [{ id: 1, testo: '#a1 #squadra' }, { id: 2, testo: 'x #squadra' }, { id: 3, testo: 'niente' }];
  assert.deepEqual(A.riepilogoTag(cose, [{ note: '#lettura' }, { note: null }]), [{ tag: 'squadra', n: 2 }, { tag: 'a1', n: 1 }, { tag: 'lettura', n: 1 }]);
  assert.deepEqual(A.conTag(cose, 'testo', 'SQUADRA').map(c => c.id), [1, 2]);
});

prova('«Ogni giorno»: solo per le cose del Giorno; la prossima è il giorno dopo (fatta in ritardo: domani)', () => {
  assert.deepEqual(A.RIPETIZIONI.map(x => x[0]), ['giorno', 'settimana', 'mese']);
  assert.deepEqual(A.ripetizioniPer('settimana').map(x => x[0]), ['settimana']);
  assert.deepEqual(A.prossimaRipetizione({ giorno: '2026-11-29', ripeti: 'giorno' }, '2026-11-29'), { giorno: '2026-11-30', scala: 'giorno' });
  assert.deepEqual(A.prossimaRipetizione({ giorno: '2026-11-25', ripeti: 'giorno' }, '2026-11-29'), { giorno: '2026-11-30', scala: 'giorno' });
  assert.equal(A.prossimaRipetizione({ giorno: '2026-11-25', scala: 'settimana', ripeti: 'giorno' }, '2026-11-29'), null);
});

prova('abitudini: la serie 🔥 di giorni (o settimane) di fila; se oggi non è fatta non si spezza; senza riga aperta non c\'è più', () => {
  const r = (testo, ripeti, giorno, fatto) => ({ testo, ripeti, giorno, scala: 'giorno', fatto_il: fatto ? giorno + 'T08:00:00Z' : null });
  const righe = [r('Leggere', 'giorno', '2026-11-25', true), r('Leggere', 'giorno', '2026-11-26', true), r('Leggere', 'giorno', '2026-11-27', true), r('Leggere', 'giorno', '2026-11-28', true), r('Leggere', 'giorno', '2026-11-29', false),
    r('Ordine', 'settimana', '2026-11-13', true), r('Ordine', 'settimana', '2026-11-20', true), r('Ordine', 'settimana', '2026-11-27', true), r('Ordine', 'settimana', '2026-12-04', false),
    r('Finita', 'giorno', '2026-11-20', true), r('Senza', null, '2026-11-29', false)];
  const ab = A.abitudini(righe, '2026-11-29');
  assert.deepEqual(ab.map(a => [a.testo, a.serie, a.fattaOra]), [['Leggere', 4, false], ['Ordine', 3, true]]);
  // fatta oggi: la serie conta anche oggi
  const dopo = A.abitudini([...righe.slice(0, 4), r('Leggere', 'giorno', '2026-11-29', true), r('Leggere', 'giorno', '2026-11-30', false)], '2026-11-29');
  assert.deepEqual(dopo.map(a => [a.serie, a.fattaOra, a.aperta.giorno]), [[5, true, '2026-11-30']]);
  // un buco spezza la serie
  assert.equal(A.abitudini([r('X', 'giorno', '2026-11-25', true), r('X', 'giorno', '2026-11-28', true), r('X', 'giorno', '2026-11-29', false)], '2026-11-29')[0].serie, 1);
});

prova('Pagina: sezioni Abitudini e Tag, «+ Un\'abitudine» con ripeti giorno, migrazione del vincolo', () => {
  const PA = fs.readFileSync(__dirname + '/../../pagina-agenda.js', 'utf8');
  assert.match(PA, /const SEZIONI_WD = \['prossimi', 'compiti', 'abitudini', 'feedback', 'chiudere', 'tag'\];/);
  assert.match(PA, /aggiungiCosa\(form, \{ ripeti: 'giorno' \}\)/);
  assert.match(PA, /<button class="testo"><span>\$\{testoConTag\(c\.testo\)\}<\/span>/);
  const M = fs.readFileSync(__dirname + '/../../supabase/migrations/20261129172000_ripeti_ogni_giorno.sql', 'utf8');
  assert.match(M, /check \(ripeti is null or ripeti in \('giorno', 'settimana', 'mese'\)\)/);
});

console.log(`\n${ok} prove superate`);
