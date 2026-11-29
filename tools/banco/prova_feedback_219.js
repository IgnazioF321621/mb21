// Nota Pagine 219: il feedback dopo l'appuntamento (MB21Agenda.feedbackDi, conFeedback, riepilogoFeedback) e dove si apre.
// Uso: node tools/banco/prova_feedback_219.js
const assert = require('node:assert/strict');
const fs = require('fs');
const A = require('../../agenda.js');

let ok = 0;
function prova(nome, fn) { fn(); ok++; console.log('OK  ' + nome); }

prova('conFeedback mette, cambia e toglie la risposta «migliorare» senza toccare quelle del coach', () => {
  const coach = [{ chiave: 'obiezioni', domanda: 'Cosa ti ha detto?', risposta: ['Non ho tempo'] }, { chiave: 'prossima', domanda: 'La prossima volta?', risposta: 'Portare il catalogo' }];
  let r = A.conFeedback(coach, '  Fare più domande  ');
  assert.equal(r.length, 3);
  assert.deepEqual(r[2], { chiave: 'migliorare', domanda: A.DOMANDA_FEEDBACK, risposta: 'Fare più domande' });
  r = A.conFeedback(r, 'Arrivare prima');
  assert.equal(r.filter(x => x.chiave === 'migliorare').length, 1);
  assert.equal(A.feedbackDi(r).migliorare, 'Arrivare prima');
  assert.deepEqual(A.conFeedback(r, ''), coach);
  assert.equal(A.conFeedback(null, ''), null);   // niente da salvare: il campo resta vuoto
  assert.deepEqual(A.conFeedback(null, 'Uno'), [{ chiave: 'migliorare', domanda: A.DOMANDA_FEEDBACK, risposta: 'Uno' }]);
  assert.equal(A.conFeedback(null, 'x'.repeat(1500))[0].risposta.length, 1000);
});

prova('feedbackDi legge anche il «per la prossima volta» e le obiezioni del coach di prima (senza Nessuna/Altro)', () => {
  const f = A.feedbackDi([{ chiave: 'freni', risposta: ['Non ho tempo', 'Nessuna', 'Altro'] }, { chiave: 'prossima', risposta: 'Chiamarlo martedì' }]);
  assert.deepEqual(f, { migliorare: '', prossima: 'Chiamarlo martedì', obiezioni: ['Non ho tempo'] });
  assert.deepEqual(A.feedbackDi('rotto'), { migliorare: '', prossima: '', obiezioni: [] });
});

prova('riepilogoFeedback: solo appuntamenti chiusi (non le telefonate), i più recenti prima, scritti e da scrivere, obiezioni contate', () => {
  const R = A.riepilogoFeedback([
    { id: 'a', tipo_azione: 'Piano Marketing', esito: 'Interessato', inizio: '2026-11-20T10:00:00Z', riflessione: A.conFeedback([{ chiave: 'obiezioni', risposta: ['Non ho tempo'] }], 'Più domande') },
    { id: 'b', tipo_azione: 'Follow Up', esito: 'Ci pensa', inizio: '2026-11-25T10:00:00Z', riflessione: [{ chiave: 'obiezioni', risposta: ['Non ho tempo', 'Costa troppo'] }] },
    { id: 'c', tipo_azione: 'Contatto', esito: 'PM Fissato', inizio: '2026-11-26T10:00:00Z' },
    { id: 'd', tipo_azione: 'Follow Up', esito: null, inizio: '2026-11-27T10:00:00Z' },
  ]);
  assert.equal(R.chiusi, 2);
  assert.deepEqual(R.scritti.map(x => x.id), ['a']);
  assert.deepEqual(R.daScrivere.map(x => x.id), ['b']);
  assert.deepEqual(R.obiezioni, [{ testo: 'Non ho tempo', n: 2 }, { testo: 'Costa troppo', n: 1 }]);
});

prova('Dopo l\'esito: se il coach non apre niente si apre la domanda del feedback (index.html); solo i propri appuntamenti, non le telefonate', () => {
  const IDX = fs.readFileSync(__dirname + '/../../index.html', 'utf8'), PA = fs.readFileSync(__dirname + '/../../pagina-agenda.js', 'utf8');
  assert.match(IDX, /const riflessione = async \(\) => \{ if \(storico\) return null; const r = await chiediRiflessione\(e, esito\); return r \|\| \(typeof chiediFeedback === 'function' \? chiediFeedback\(e, esito\) : null\); \};/);
  assert.match(PA, /const FEEDBACK_DOPO_ESITO = true;/);
  assert.match(PA, /const mioAppuntamento = e => !!e && !!ST\.utente && e\.user_id === ST\.utente\.id && e\.tipo_azione !== 'Contatto';/);
  assert.match(PA, /const SEZIONI_WD = \['prossimi', 'compiti', ('abitudini', )?'feedback', 'chiudere'(, '[a-z]+')*\];/);
});

console.log(`\n${ok} prove superate`);
